# Social Science (ELI10)

A plan for the Social Science book, from the scanned chapters in `tmp/books/Social Science - Unit-3-6.pdf` (book pages 53 to 74). The scan has three units: Unit 3 (You’ve got Rights and Duties), Unit 5 (Citizens and Civic Action), and Unit 6 (Aryan Migration and Vedic Ages). The book lists Unit 4 (World Geography) with no pages, and Units 1 and 2 (Government and Democracy, Greek Civilization) aren’t in the scan. Those wait for their chapters.

## The idea: the rule lives in the page

Science pages have experiments. Social Science has rules, people, places, and time, so its pages become small worlds with rules she can switch on and off, and see what happens.

The model is DragDropMath (see `references.md`): in it, you drag the parts of an equation, and they only move in ways the math allows. The rule isn’t a sentence to memorize; it’s what the page lets you do. For Social Science:

- **Run it, don’t read it.** She plays a part in the system: the polling officer, the class that writes its own rules, the rajan’s assembly. The page works the way the real thing works.
- **Switch a rule off.** Every page has at least one rule she can turn off, and the world shows why it’s there (no ink on fingers: someone votes twice; no rules in class: chaos).
- **Things to place, not words to match.** Drag events onto a timeline that only accepts the right order; place kingdoms on a map; stack family, clan, tribe, village. A drag-to-match quiz of terms is a worksheet; avoid it.
- **Cello keeps the habit**: reacts to what she does, never scolds; “Try this!” stars; “Fast facts”; tap-to-learn cards; Ask Cello.

## How it’s built

- Pages live in `public/10/social-science/` (`index.html`, `unit-N.html`, `topics/<name>.html`), the same shape as Science.
- These pages are 2D (HTML and SVG), with no Three.js. `js/lesson.js` (`createLesson()`) is the 2D twin of `createExplorer()`: Cello, stars, tap-to-learn parts (`data-part`), the info card, and Ask Cello.
- Dragging uses pointer events (HTML5 drag and drop doesn’t work on touch), with tap-to-pick and tap-to-place as the fallback. Controls stay at least 44px, and pages fit 390px wide.
- Topic ids stay unique across books, since stars are kept by id.
- Ask Cello answers for the page’s subject, not just science.

## Units and lessons

All of these are live (2026-11-30). Election day was the pilot, and the rest followed its pattern. What each page states, and how it was checked, is in “Fact register” below.

### Unit 3: You’ve got Rights and Duties

1. **A class with no rules.** A busy classroom and a game of snakes and ladders. Switch rules on one at a time (arrive on time, take turns with the dice, lunch at lunchtime) and watch the chaos settle. Then add too many silly rules, and see that more rules isn’t better either.
2. **Build the Preamble.** Five big words (sovereign, socialist, secular, democratic, republic) as tiles; each one, placed, changes a small country on screen (a flag goes up, every temple, mosque, church, and gurdwara is welcome, people line up to vote, and so on).
3. **Rights and duties.** Six rights as shields. Everyday scenes come along (a girl wants to pick her own job; a festival; a court case); she raises the shield that protects it. Then the duties side: the same scenes, but what she owes back.
4. **The rulebook grows (amendments).** The Constitution as a book that can get new pages: duties added in 1976, the parents’ education duty in 2002, the voting age lowered to 18 in 1989.

### Unit 5: Citizens and Civic Action

1. **Circles of citizenship.** Rings around her: home, school, neighborhood, city, state, country. Tap a ring to see a right and a duty at that level.
2. **Fix the neighborhood.** A walk around a colony with a broken swing, a blocked drain, litter, a leaky tap. Public and private property; who fixes what, and what citizens can do (Task 1 in the book, played).
3. **Election day.** She runs a polling booth: check the voter card (18 and over), check the finger for ink, ink it, and send them to the voting machine. Switch off the ink and someone sneaks back to vote twice; switch off the secret screen and a bossy man changes how people vote. Count the votes at the end.

### Unit 6: Aryan Migration and Vedic Ages

1. **The long walk.** A map from the grasslands north of the Caspian and Black Seas, through the passes of the northwest, into the land of seven rivers (Sapta Sindhu). Herds need grass; drag the herd to where the grass is.
2. **Word cousins.** “Mother” and “father” in Sanskrit, Latin, Greek, and German, as cards that line up and show the shared sounds.
3. **Clues from the ground.** A dig: brush away soil to find painted grey ware and black-and-red ware, and date them. How historians know what they know.
4. **A Vedic village.** Build a wattle and daub house; meet the rajan, the sabha, and the samiti; cattle as wealth; barter instead of money.
5. **Janapadas to mahajanapadas.** A map game: small tribal lands merge into 16 big ones; Magadha grows. Monarchies (a king, passed down) beside republics (gana-sanghas, chosen chiefs). Links back to Greek city-states when that unit arrives.
6. **Timeline.** Drag events onto a timeline that only accepts the right order, from the end of the Indus cities to Ashoka.

## Tone for Unit 6

Unit 6 covers a migration historians still discuss, the varna system, religion, and slavery, on a site shared with her school and the neighbors’ kids. The same rule as the cancer page:

- Say “historians think”, and show the evidence (pots, words, the Rig Veda) before the conclusion.
- “Aryan” is a name for a group of languages and the people who spoke them, not a race. They came over many generations, mixed with the people already here, and learned from them (the word for plough, *langala*, came from a local language).
- Varna: describe it once, plainly; say that it later became fixed by birth, that this was unfair, and that the Constitution’s Right to Equality says everyone is equal, whatever family they’re born into. No pyramid she can play with.
- Religion: what people worshipped then, described with respect, never compared.
- Calm, never blaming any group, today or then.

## Facts to keep right

Where the book disagrees, the site keeps the right fact (as with Science).

| The book says | The site says |
| --- | --- |
| India has 29 states | 28 states and 8 union territories (since 2020) |
| Ambedkar chaired the Constituent Assembly | He chaired its **Drafting Committee**; Dr Rajendra Prasad was President of the Assembly |
| Fundamental Duties added in 1976 (including the parents’ one) | Ten duties came in 1976 (42nd Amendment); the eleventh, parents sending children aged 6 to 14 to school, came in 2002 (86th Amendment) |
| (Voting at 18) | Right, since 1989; it was 21 before that |
| Latin for mother is “mateer” | *mater* (Greek *mētēr*, German *Mutter*, Sanskrit *mātṛ*) |
| The Aryans came from the Caspian Sea area in southern Russia | The grasslands (steppes) north of the Caspian and Black Seas, then Central Asia; historians still discuss the details |
| They crossed the Himalayas | They came through the passes of the northwest (the Hindu Kush) |
| They brought iron | Iron’s start in India is still debated. The Rig Veda’s metal (*ayas*) was most likely copper or bronze; iron spread in north India in later Vedic times, from about 1200 to 1000 BCE. Say “historians think” |
| kula, then vis, then jana, then grama | The usual textbook order is kula (family), grama, vis (clan), then jana (tribe), but sources disagree about grama and vis. The page nests family inside clan inside tribe, and leaves grama out of the order |
| Ashoka came to the throne in 213 BCE (timeline) | About 268 BCE (crowned about 269; some say he took power about 273) |
| Mahavira born 599 BCE, Buddha 563 BCE | Those are the traditional dates; many historians now place both later. Say “about” |
| Vedas written down around the 2nd century BCE | Not known for sure; they were passed on by memory for a very long time. Keep to that |

Checked on 2026-11-30 against a second source: the 86th Amendment (2002) added duty 51A(k); Ashoka about 268 BCE; the kula, grama, vis, and jana order, and iron’s dates, are both still debated. A lesson states only what this table holds, and hedges where it says “debated”.

## Pilot facts (Election day)

- Indians aged 18 and over can vote (since 1989).
- The Election Commission of India was set up on 25 January 1950; that day is National Voters’ Day.
- A purple mark of ink (with silver nitrate in it) goes on the left index finger, and lasts for days, so no one can vote twice.
- Electronic voting machines have been used everywhere in India since the 2004 general election. A paper slip (VVPAT) shows the voter’s choice for about seven seconds, then drops into a sealed box.
- Since 2013, the machine has a NOTA (“None of the above”) button.
- Voting is secret: no one may see or ask how you voted.
- About 98 crore people could vote in the 2024 general election (97.98 crore by the Election Commission’s count), the biggest election in the world.
- Every general election, a polling booth is set up deep in the Gir forest for just one voter, a temple priest (again in 2024), because no voter should have to go more than 2 km to vote.

## Fact register

What each lesson states beyond the book, and how it was checked (2026-11-30). “Search” means checked with a web search against at least one solid source; “known” means common knowledge, not searched. Recheck a “known” line before leaning on it.

- **Rules:** Snakes and Ladders began in India as Gyan Chaupar, with no date given (search). The MCC has kept the Laws of Cricket since 1788 (search). Vehicles in India keep to the left (search).
- **Preamble:** The Constitution was adopted on 26 November 1949 (Constitution Day) and came into force on 26 January 1950 (Republic Day). Ambedkar chaired the Drafting Committee, and Rajendra Prasad presided over the Assembly. “Socialist”, “secular”, and “integrity” were added in 1976 (search). Prem Behari Narain Raizada handwrote the English original, and Nandalal Bose’s artists decorated it (search). The President is elected by MPs and MLAs (search). The Preamble text matches legislative.gov.in.
- **Six rights:** Property came off the list in 1978 and is still protected by law, under Article 300A (search). Ambedkar called Constitutional Remedies “the very soul … and the very heart” in his 9 December 1948 speech (search). The Right to Education Act was passed in 2009, and the 86th Amendment came in 2002 (table).
- **The rulebook grows:** More than 100 amendments, 106 by 2023 (search). Article 368 needs two-thirds of members present and voting, plus a majority of each house (search). Some changes also need half of the states (search). The Lok Sabha has 543 elected seats (search). Most Rajya Sabha members are elected by state assemblies, and 12 are nominated (known). The 61st Amendment was passed in December 1988 and took effect on 28 March 1989 (search).
- **Circles of citizenship:** 28 states and 8 union territories (search). MLAs and MPs (search). Article 21A and 51A(a) (search).
- **Fix the neighborhood:** City bodies look after drains, streetlights, and trash, and some states have water boards (search, 12th Schedule). What an RWA does (search). The ASI cleans monuments, and defacing one is an offense (search).
- **Election day:** 18 since 1989 (search). Ink goes on the left forefinger, under Rule 49K, and is made with silver nitrate (search). VVPAT shows the slip for about 7 seconds (search). There was a Gir forest booth for one voter in 2024 (search). About 98 crore registered voters in 2024 (search, Election Commission). The Election Commission dates from 25 January 1950, NOTA from 2013, and EVMs in every seat from 2004 (known).
- **The long walk:** The earliest undisputed horse remains are from the Swat culture (search). The Indus fading is dated about 1900 BCE, with sources from 2000 to 1700 (search). *langala* came from a local language, and whether it was Munda or Dravidian is disputed (search).
- **Word cousins:** The mother, father, three, and new sets in Sanskrit, Latin, Greek, German, and English (search). Hindi *pitā* (search). Hindi *mātā* (search). Hindi *tīn* and *nayā*, and Tamil *putiya* (known). Tamil *ammā*, *appā*, and *mūṉṟu* (search).
- **Clues from the ground:** Superposition and intrusive pits (search). Painted gray ware about 1200 to 600 BCE (search). B. B. Lal at Hastinapur, 1950 to 1952 (search). Radiocarbon dating of charcoal (search).
- **A Vedic village:** From the book and the table. “About 3,000 years ago” is a round number inside the Vedic period.
- **Janapadas:** The 16 names and their rough places (search). Bimbisara took Anga, and Ajatashatru took Kosala and the Vajjis (search). Rajagriha came first, then Pataliputra (search). “Janapada” means the land where the jana set its foot, and women, dasas, and kammakaras were kept out of gana assemblies (search, NCERT Class 6). Magadha’s rivers, iron, and elephants (search, study guides).
- **Timeline:** Bimbisara about 540 BCE, with sources giving 546 to 543 (search; one source dates him much later). Chandragupta Maurya about 321 BCE (search). Ashoka about 268 BCE (search). The Buddha and Mahavira lived at the same time, in the same region (known).

## Still open

- **Six rights, remedies scene:** a village goes to court over a dirty river. That rests on the right to life (Article 21), which sits under Right to Freedom; the page just says the courts can give a right back.
- **Fix the neighborhood:** the colony park is “public property”, following the book’s simple split, though a colony park is really shared by its residents.
- **Dragging:** `js/drag.js` doesn’t scroll the page during a drag; on a long page, tap-to-pick, then scroll, then tap.

## Next steps

- Read each Unit 6 page with her, and watch for anything that lands wrong; that unit carries the most care.
- Units 1, 2, and 4 when their chapters are scanned. Greek city-states (Unit 2) pair well with janapadas (Unit 6).
