"""Calculations for the Bamako solar pumping project.

The model distinguishes between the available borehole flow rate and the
selected pump flow rate.
"""

from dataclasses import dataclass

soleil, rendement_solaire = 5.34, 0.75
tension_pompe_v, courant_pompe_a = 24.0, 2.3


@dataclass(frozen=True)
class DonneesPompage:
    volume_journalier_l: float = 2624.0
    debit_forage_m3_h: float = 0.60
    debit_pompe_m3_h: float = 0.390
    niveau_dynamique_m: float = 12.0
    hauteur_arrivee_m: float = 5.5
    pertes_tuyau_m: float = 1.0
    longueur_tuyau_m: float = 50.0
    diametre_interieur_mm: float = 20.0
    puissance_electrique_pompe_w: float = tension_pompe_v * courant_pompe_a
    ensoleillement_h_j: float = soleil
    rendement_systeme_solaire: float = rendement_solaire
    puissance_panneaux_wc: float = 150.0
    volume_reservoir_m3: float = 3.0


def calculer(donnees: DonneesPompage = DonneesPompage()) -> dict[str, float]:
    """Calculates pumping and solar sizing indicators."""
    if donnees.volume_journalier_l < 0:
        raise ValueError("Daily volume cannot be negative.")
    if donnees.debit_forage_m3_h <= 0 or donnees.debit_pompe_m3_h <= 0:
        raise ValueError("Flow rates must be greater than zero.")
    if donnees.puissance_electrique_pompe_w <= 0:
        raise ValueError("Electrical power must be greater than zero.")
    if donnees.ensoleillement_h_j <= 0:
        raise ValueError("Sun hours must be greater than zero.")
    if not 0 < donnees.rendement_systeme_solaire <= 1:
        raise ValueError("Solar efficiency must be between 0 and 1.")
    if min(
        donnees.niveau_dynamique_m,
        donnees.hauteur_arrivee_m,
        donnees.pertes_tuyau_m,
    ) < 0:
        raise ValueError("Heights and losses cannot be negative.")

    hauteur_totale_m = (
        donnees.niveau_dynamique_m
        + donnees.hauteur_arrivee_m
        + donnees.pertes_tuyau_m
    )
    debit_pompe_l_h = donnees.debit_pompe_m3_h * 1000
    temps_pompage_h_j = donnees.volume_journalier_l / debit_pompe_l_h

    # P_h (W) = rho*g*Q*H, with Q in m³/s.
    debit_m3_s = donnees.debit_pompe_m3_h / 3600
    puissance_hydraulique_w = 1000 * 9.81 * debit_m3_s * hauteur_totale_m
    rendement_pompe_pct = (
        puissance_hydraulique_w / donnees.puissance_electrique_pompe_w * 100
    )

    energie_journaliere_wh = (
        donnees.puissance_electrique_pompe_w * temps_pompage_h_j
    )
    puissance_pv_min_wc = (
        energie_journaliere_wh
        / (donnees.ensoleillement_h_j * donnees.rendement_systeme_solaire)
    )

    return {
        "hauteur_totale_m": hauteur_totale_m,
        "puissance_electrique_pompe_w": donnees.puissance_electrique_pompe_w,
        "debit_forage_m3_h": donnees.debit_forage_m3_h,
        "debit_pompe_m3_h": donnees.debit_pompe_m3_h,
        "debit_pompe_l_h": debit_pompe_l_h,
        "temps_pompage_h_j": temps_pompage_h_j,
        "puissance_hydraulique_w": puissance_hydraulique_w,
        "rendement_pompe_pct": rendement_pompe_pct,
        "energie_journaliere_wh": energie_journaliere_wh,
        "puissance_pv_min_wc": puissance_pv_min_wc,
        "debit_compatible_forage": float(
            donnees.debit_pompe_m3_h <= donnees.debit_forage_m3_h
        ),
        "puissance_panneaux_wc": donnees.puissance_panneaux_wc,
        "volume_reservoir_m3": donnees.volume_reservoir_m3,
    }


if __name__ == "__main__":
    resultats = calculer()
    print("RESULTS — SOLAR PUMPING IN BAMAKO")
    for nom, valeur in resultats.items():
        if nom == "debit_compatible_forage":
            print(f"{nom}: {'yes' if valeur else 'no'}")
        elif nom == "puissance_pv_min_wc":
            panneaux = valeur
            print(f"panels: {panneaux:.4f} Wp")
        else:
            print(f"{nom}: {valeur:.2f}")
