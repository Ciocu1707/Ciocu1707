# FACTS — Telecomanda televizorului (How It's Built)

Telecomanda din film este un **model schematic** al unei telecomenzi cu infraroșu, nu un model anume. Pe ecran scrie „model”.

Surse (citite pe 12 dec. 2026):
- https://en.wikipedia.org/wiki/Remote_control (secțiunea Technique)
- https://en.wikipedia.org/wiki/Consumer_IR
- https://en.wikipedia.org/wiki/Keyboard_technology (rubber dome / membrane)

| Afirmație din narațiune | Formularea citată |
|---|---|
| Butonul de cauciuc are dedesubt un strat care conduce curentul și închide circuitul | "a rubber dome sheet is placed above the membranes, ensuring that the domes align with the contact pads … To close the circuit, the dome must be compressed far enough for the … contacts to meet" · "the conductive ink on the back of the polydome connects with the bottom layer of the circuit" |
| Un cip (microcontroler) află ce buton ai apăsat și îl transformă într-un cod | "many remotes may be based on [microcontroller] chips today" · "Transmission of the IR commands requires only a microcontroller and an infrared LED" · "the codes sent may have more to do with the row and column positions on the remote" |
| Codul e digital (șir de impulsuri) | "send digitally coded pulses of infrared radiation" |
| În vârf, un LED trimite impulsuri de lumină infraroșie | "A transmitter is often a light-emitting diode (LED) which is built into the pointing end of the remote control handset" · "sends out a stream of pulses of infrared light when the user presses a button" |
| Ochiul nu vede lumina, camera telefonului o vede | "infrared light, which is invisible to the human eye but can be seen through a digital camera, video camera or phone camera" |
| La multe telecomenzi, lumina pâlpâie de 38.000 de ori pe secundă | "The most commonly used protocol is the NEC protocol, which specifies a carrier frequency of 38kHz" |
| Fiecare buton are tiparul lui | "The infrared light pulses form a pattern unique to that button" |
| Senzorul televizorului prinde impulsurile și citește codul | "These receivers include a photo-diode, an automatic gain control (AGC) circuit, and a demodulator. The demodulated signal is then decoded with a microcontroller" · "The receiver in the device recognizes the pattern and causes the device to respond accordingly" |
