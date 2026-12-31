# Solar pumping for a garden in Bamako
This project designs a solar water pumping system to irrigate a
225 m² garden (tomato and onion) from a borehole in Bamako, Mali.

PV panels power a submersible pump during the day, and water is
stored in a tank, so no battery is needed.

**[Open the online app](https://solar-pumping-msjuw2jwe5l4kzodhr85rz.streamlit.app/)**

[View the project sheet in English (PDF)](docs/Solar_pumping_project_sheet.pdf)

## Objective

Size a solar pumping system with a tank, without a battery,
for a 225 m² garden (tomato and dry onion).

## App overview

![Bamako garden dashboard with a 92.7333 Wp photovoltaic minimum and NASA POWER monthly data](docs/tableau-de-bord.png)

## Reference results

* Peak daily requirement: 2,624 L/day
* Reference total head: 18.5 m (12 + 5.5 + 1 m of losses)
* Pump: SHURflo 9300 (24 V DC)
* Flow rate confirmed on the manufacturer’s curve: 0.390 m³/h at the selected operating point
* Nominal electrical power: 55.2 W
* Panels: 150 Wp
* Tank: 3 m³
* Battery: none

## Schematic diagram

At the peak of 2,624 L/day, two days of autonomy require 5.248 m³ of usable storage. The planned 3 m³ tank covers a little more than one day if its entire volume is usable.![Solar-powered pumping circuit, from the panels to the garden via the controller, the submersible pump, and the tank](docs/shemag.jpeg)

## Run the app

To run the app from the repository:

```bash
python -m pip install -r requirements.txt
python -m streamlit run app.py

```

The project reference is 5.34 h/day. NASA POWER mode applies the daily average horizontal irradiation of the selected month. In April 2026, the value consulted for Bamako is 6.9612 equivalent h/day. If the data is missing, the app uses the displayed fallback value. [NASA POWER monthly series](https://power.larc.nasa.gov/api/temporal/monthly/point?parameters=ALLSKY_SFC_SW_DWN&community=RE&longitude=-8.0&latitude=12.65&format=JSON&start=2026&end=2026)

## Files

* donnees.md: collected data and sources
* calculs.md: calculations and equipment selection
* calculs.py: calculation engine
* app.py: connection between Streamlit, NASA POWER, and the calculation engine
* interface/: interactive dashboard, charts, and local assets

The dashboard provides the **Overview**, **Solar**, **Hydraulics**, and **Settings** views. Choose the month and source at the top of the page, or edit the garden data in Settings and then select **Apply settings**. The handles let you reorder cards with a mouse, touch, or keyboard. The order is saved for each view in the browser.

## Status

Calculations aligned with the project data and with the flow rate confirmed by the
manufacturer’s curve.
