"""Tableau de bord de pompage solaire. Le moteur de dimensionnement reste calculs.py."""
from dataclasses import asdict
from http.client import HTTPException
import json
from math import isfinite
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

import streamlit as st
from streamlit.components.v1 import declare_component

from calculs import DonneesPompage, calculer, courant_pompe_a, tension_pompe_v

st.set_page_config(page_title="Pompage solaire · Bamako", page_icon="☀️", layout="wide")
st.markdown("""<style>
.stMainBlockContainer{max-width:1600px;padding:0 .65rem 1rem}
[data-testid="stHeader"]{display:none}
.stApp{background:#122825}
iframe[title^="app."]{display:block}
</style>""", unsafe_allow_html=True)

dashboard = declare_component("pompage", path=str(Path(__file__).parent / "interface"))
solar_key = "ALLSKY_SFC_SW_DWN"
defaults = asdict(DonneesPompage())
del defaults["puissance_electrique_pompe_w"]
defaults.update(tension=tension_pompe_v, courant=courant_pompe_a, latitude=12.65,
                longitude=-8.0, annee=2026, mois=4, source="projet")


@st.cache_data(ttl=3600, show_spinner=False)
def monthly(url):
    with urlopen(url, timeout=8) as response:
        data = json.load(response)
    if data["parameters"][solar_key]["units"] != "kW-hr/m^2/day":
        raise ValueError("Unité solaire inattendue")
    return data["properties"]["parameter"][solar_key]


def validate(raw):
    values = {k: float(raw[k]) for k in defaults if k != "source"}
    if not all(isfinite(v) for v in values.values()):
        raise ValueError("Valeur numérique invalide.")
    for k in ("annee", "mois"):
        if not values[k].is_integer():
            raise ValueError("Date invalide.")
        values[k] = int(values[k])
    limits = {"latitude": (-90, 90), "longitude": (-180, 180), "annee": (1984, 2100),
              "mois": (1, 12), "rendement_systeme_solaire": (0.0001, 1)}
    zero_ok = {"volume_journalier_l", "hauteur_arrivee_m", "niveau_dynamique_m",
               "pertes_tuyau_m", "puissance_panneaux_wc", "volume_reservoir_m3"}
    for k, v in values.items():
        low, high = limits.get(k, (0 if k in zero_ok else 0.000001, float("inf")))
        if not low <= v <= high:
            raise ValueError(f"Valeur hors plage ({k}).")
    if raw["source"] not in ("projet", "nasa"):
        raise ValueError("Source solaire inconnue.")
    return {**values, "source": raw["source"]}


p = st.session_state.get("projet", defaults)
url = "https://power.larc.nasa.gov/api/temporal/monthly/point?" + urlencode({
    "parameters": solar_key, "community": "RE", "longitude": p["longitude"],
    "latitude": p["latitude"], "format": "JSON", "start": p["annee"], "end": p["annee"]})
try:
    year = monthly(url)
except (OSError, HTTPException, KeyError, TypeError, ValueError):
    year = {}
series = []
for month in range(1, 13):
    value = year.get(f"{p['annee']}{month:02d}")
    series.append(value if isinstance(value, (float, int)) and isfinite(value) and value > 0 else None)
selected = series[p["mois"] - 1]
sun = selected if p["source"] == "nasa" and selected is not None else p["ensoleillement_h_j"]
inputs = {k: p[k] for k in DonneesPompage.__dataclass_fields__ if k in p}
inputs.update(ensoleillement_h_j=sun, puissance_electrique_pompe_w=p["tension"] * p["courant"])
results = calculer(DonneesPompage(**inputs))
update = dashboard(params=p, results=results, months=series, sun=sun, url=url,
                   defaults=defaults, key="station")
if update is not None and update != p:
    try:
        st.session_state.projet = validate(update)
    except (ValueError, TypeError, KeyError) as error:
        st.error(str(error))
    else:
        st.rerun()
