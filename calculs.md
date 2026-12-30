# Calculations

**Project: solar pumping — Bamako, Mali**

## 1. Calculation inputs

* Peak daily requirement: 2,624 L/day
* Available borehole flow rate in the dry season: 0.60 m³/h
* Selected pump flow rate, confirmed on the manufacturer’s curve: 0.390 m³/h = 390 L/h
* Dynamic water level: 12 m
* Delivery height: 5.5 m
* Pipe losses: 1 m
* Total head: 18.5 m
* Nominal electrical power of the pump: 55.2 W
* Irradiation / sun hours: 5.34 h/day
* Overall solar system efficiency: 0.75

## 2. Results

| Item | Calculation | Result |
| --- | --- | --- |
| Total head | 12 + 5.5 + 1 | **18.5 m** |
| Electrical power of the pump | 24 V × 2.3 A | **55.2 W** |
| Pump efficiency | 100 × 2.725 × 0.390 × 18.5 ÷ 55.2 | **35.62 %** |
| Pumping duration at peak | 2,624 ÷ 390 | **6.73 h ≈ 6.7 h** |
| Daily energy | 55.2 × (2,624 ÷ 390) | **371.3969 Wh/day** |
| Minimum power based on energy | 371.3969 ÷ (5.34 × 0.75) | **92.7333 Wp** |
| Flow rate compatible with borehole | 0.390 ≤ 0.60 m³/h | **Yes** |

## 3. Calculation verification

### Total head

The reference total head adds the lift height, the delivery height, and the assumed head losses:

$$H = 12 + 5.5 + 1 = 18.5\;m$$

### Pump efficiency

Hydraulic power is calculated with the flow rate of 0.390 m³/h:

$$P_h = 2.725 \times 0.390 \times 18.5 \approx 19.66\;W$$

$$\eta = \frac{19.66}{55.2} \times 100 \approx 35.6\%$$

### Pumping duration

$$t = \frac{2\,624}{390} = 6.728\;h/day$$

### Daily energy

$$E = 55.2 \times \frac{2624}{390} \approx 371.3969\;Wh/day$$

### Photovoltaic power

$$P_{PV,min} = \frac{371.3969}{5.34 \times 0.75} \approx 92.7333\;Wp$$

## 4. Equipment

| Item | Value |
| --- | --- |
| Panels | 150 Wp |
| PV minimum | 92.7333 Wp |
| Gap between planned panels | 150 − 92.7333 = **57.2667 Wp** |
| Tank | 3 m³ |
| Storage gap for two peak days | 2 × 2.624 = 5.248 m³ usable required. Short by at least **2.248 m³**. |
| Battery | None |
| Controller | 24 V compatible pump controller |
| Wiring | 24 V DC |

## 5. Additional acquired information

* Pipe losses: 1 m.
* Overall solar system efficiency: 0.75.
* Sun hours: 5.34 h/day.
* Production target: 2,624 L/day with 150 Wp.
* Pump controller and wiring at 24 V.

## 6. Extra

| Energy balance parameter | Value |
| --- | --- |
| Sun hours | 5.34 h/d |
| Overall solar efficiency | 0.75 |
| PV minimum | 92.7333 Wp |

* The flow rate of 0.390 m³/h at the selected operating point is confirmed on the manufacturer’s curve.
* The 3 m³ volume corresponds to water storage; no electrical battery is planned.
