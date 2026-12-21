/**
 * Orterna där liftkortet och pistkartan står först på ortsidan.
 *
 * Styrelsen 21 december 2026, förslag 2: de sex orterna ligger på plats
 * 9–12 i Google för "liftkort <ort>" och "pistkarta <ort>" men får nästan
 * inga klick, och på mobilen låg priset sju skärmar ner. Här kommer
 * rubriken "Liftkort <ort> 2026/27" med priset i första meningen och
 * "Pistkarta <ort>" före beskrivningen. Övriga orter behåller sin
 * ordning, så att effekten går att mäta mot dem (export runt 18 januari
 * 2027; siffrorna före bygget ligger i
 * /mnt/project-files/alpkoll/ortsidefix/).
 */
export const LIFTKORT_FORST = new Set(['idre-fjall', 'trysil', 'klappen', 'hemsedal', 'are', 'branas'])

/**
 * Namnet i rubriken "Pistkarta <namn>". Funäsfjällen söks som Funäsdalen,
 * byn där de flesta bor.
 */
const PISTKARTA_NAMN = { funasfjallen: 'Funäsfjällen och Funäsdalen' }

export function pistkartaNamn(ort) {
  return PISTKARTA_NAMN[ort.slug] || ort.name
}
