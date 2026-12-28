# TableTurn decision log

Kept in the repository as the BRD (Annexure A.4) requires. Every client answer that changes the build goes here with its date.
The full wording, with the reasons, is in the design document (Section 12, Appendix B and Appendix C).

## Confirmed by the client

| ID | Date | Decision |
| --- | --- | --- |
| DL-01 | 18 Dec 2026 | Orders taken offline are stored on the tablet, marked Waiting to send, and sent once when the internet returns. No tablet-to-kitchen link over the local network. |
| DL-02 | 18 Dec 2026 | The Murthal AC extra of Rs 10 is one rule on the Curry category at the Murthal AC hall only. Never typed into a rate. |
| DL-03 | 18 Dec 2026 | Captain tablets show Hindi and English names. Station screens show Hindi first. |
| DL-04 | 18 Dec 2026 | Shiv Shakti duplicate merged, keeping the first row. |
| DL-05, DL-11 | 18 and 21 Dec 2026 | Bus tickets go first only at the tandoor (bread batch count). Every other station, curries included, is first come, first served. Options "bus first everywhere" are not to be built. |
| DL-06 | 18 Dec 2026 | Missing Hindi or English names stay blank in the build until Balwinder Singh confirms them. Nothing is translated or guessed. |
| DL-07 | 18 Dec 2026 | Each name is tied to its MENU sheet row number, not to the item code, because codes repeat. |
| DL-08 | 18 Dec 2026 | Chai (PR138) stays at Rs 30 in both the Open area and the AC hall until the client decides the AC rate. |
| DL-09 | 18 Dec 2026 | Design approved for the first slice only. No build beyond it until the client approves the slice in writing. |
| DL-10 | 18 Dec 2026 | The build keeps to DL-05, DL-02, DL-08 and DL-06. |
| DL-12 | 21 Dec 2026 | The tandoor priority must be clearly visible: a "Bus first" group at the top of the tandoor screen with the bus number. |
| CR-01 | 21 Dec 2026 | Pre-booking approved for the January release. R26 and R8 move to a later release. Up to 3 hours ahead, cancelled by hand only, administrator and shift manager enter, thalis only, kitchen sees each operator. Built after the first slice is approved. |
| CR-02 | 21 Dec 2026 | Not accepted: bus orders first at every station. |
| DL-13 | 26 Dec 2026 | First slice approved in writing as built (PIN sign-in, table ordering, kitchen tickets by station, Ready, counter items make no ticket). The next part of the build may start. |
| DL-14 | 26 Dec 2026 | Chai stays at Rs 30 in both areas for now. Not decided whether the AC hall rate differs. (Repeats DL-08.) |
| DL-15 | 26 Dec 2026 | Missing Hindi and English names stay blank until Balwinder Singh sends them. (Repeats DL-06.) |
| DL-16 | 26 Dec 2026 | No item has a daily limit. Build only the sold-out switch. |
| DL-17 | 26 Dec 2026 | Packaged items at MRP is correct for now (confirms A-11). Accounts confirms the MRP figures separately. |

## Open questions (do not build until the client answers)

| ID | Question |
| --- | --- |
| Q-01 | Chai AC hall rate. Provisional Rs 30 in both areas until decided. |
| Q-02 | Operator deals that are unclear: the Rs 220 special thali, chai free, and the number of free staff on the 15% off deal. **Do not build these deals** until the client confirms the detail. |
| Q-06 | Accounts (Manoj Gupta) to confirm the MRP of the 7 packaged items. |
| Q-07 | The client wants the test server link when it is ready. |
| Q-08 | Balwinder Singh to send the 51 missing Hindi and English names. |

## Assumptions still waiting for confirmation

A-01 each round is its own order. A-03 queue order across tablets. A-04 offline sign-in. A-05 sent orders kept until 06:00. A-06 late offline orders priced at current rates.
A-07 and A-08 Murthal extra is per portion and sits inside percentage deals. A-09 and A-10 station alias map (Counter items have no ticket; Tawa goes to TANDOOR; Kadhai to MAIN; Fry and Sweet to HALWAI).
A-11 MRP items load at MRP. A-12 N and band mean inactive. A-13 non-captains use a password. A-14 same-dish duplicate codes held. A-17 show the name that exists.
A-19 and A-20 pre-booking kitchen view and arrival. See the design document, Section 12.

## Assumptions made while building the sold-out switch (27 Dec 2026)

A-23 The menu address lists only what is on sale (BRD Annexure A.3). Sold-out items are listed apart under `soldOut`, so every till and kitchen screen can show them. A-24 One sold-out item refuses the whole order, and nothing of it is saved. The captain takes it off and sends again.
Both wait for the client's confirmation when she sees the test server.

## First-slice build notes

- The first-slice seed uses the proposed station alias map (A-09, A-10). It is not final until the Head Cook confirms.
- AC hall tables 41 to 60 exist but are switched off. They open when the Murthal AC pricing rule (DL-02) is built, so no AC order can be priced without the extra.
