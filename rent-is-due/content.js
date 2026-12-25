// Rent Is Due: every day that can happen to you, as plain data.
// c is money, e is energy, j is joy, w is how work sees you. p is the chance the good version happens, otherwise bad happens.
(function (root) { // keep names private
  "use strict"; // catch silent mistakes
  const EVENTS = [ // when: "week" is Monday to Friday, "end" is the weekend. need and not check things you own.
    { id: "salad", when: "week", t: "The $19 salad", s: "Your coworkers are walking to the salad place. The line is a personality test.", o: [ // lunch
      { t: "Get the salad", c: -19, j: 5, w: 4, out: "It was leaves. You did hear all the office gossip, though." }, // social lunch
      { t: "Halal cart, extra white sauce", c: -11, j: 7, e: 3, out: "Best meal in the city. No notes." }, // good value
      { t: "Eat the sad desk sandwich", c: -3, j: -5, out: "The bread was wet. Nobody knows why." }, // cheap
    ] }, // end salad
    { id: "late", when: "week", t: "Signal problems at 59th Street", s: "The train has stopped in a tunnel. The conductor made an announcement in what may have been English.", o: [ // commute
      { t: "Get out and take a car", c: -38, w: 3, e: 2, out: "You passed your own train twice in traffic." }, // expensive
      { t: "Wait it out", e: -4, p: 0.55, w: 0, out: "It moved after nine minutes. The whole car nodded at each other.", bad: { e: -8, w: -12, out: "Fifty minutes. You missed the meeting and befriended a man with a parrot." } }, // gamble
      { t: "Walk the last 31 blocks", e: -11, j: 2, w: -3, out: "You arrived sweaty, but with a strong opinion about Midtown." }, // free
    ] }, // end late
    { id: "roommate", t: "Your roommate ate your leftovers", s: "The container was labeled. It had your name, the date and a small drawing of a skull.", o: [ // roommate
      { t: "Leave a passive aggressive note", j: 4, p: 0.5, out: "They left an apology and half a cheesecake.", bad: { j: -6, out: "They replied on the same note. Now there is a thread." } }, // note
      { t: "Buy dinner and move on", c: -17, e: 4, j: 2, out: "Peace has a price, and it is pad thai." }, // pay
      { t: "Eat their yogurt", j: 6, e: 2, p: 0.7, out: "Justice was peach flavored.", bad: { c: -14, j: -4, out: "It was their medicine yogurt. You bought four more." } }, // revenge
    ] }, // end roommate
    { id: "drinks", when: "week", t: "\"Quick drink?\"", s: "It is Thursday in spirit. Your team is going to a rooftop where a soda costs $9.", o: [ // work drinks
      { t: "Go, and stay for all of it", c: -54, j: 13, w: 8, e: -12, out: "Your manager told you about his divorce. You are family now." }, // full night
      { t: "One seltzer, then vanish", c: -9, j: 3, w: 5, e: -4, out: "You held it like a cocktail. Perfect crime." }, // smart
      { t: "Say you have plans", j: -4, e: 7, w: -3, out: "The plans were a shower and a video about bridges." }, // stay home
    ] }, // end drinks
    { id: "brunch", when: "end", t: "Brunch for eleven", s: "One bill. Eleven people. Someone just said \"let's split it evenly\" after ordering lobster.", o: [ // brunch
      { t: "Split it evenly", c: -58, j: 9, out: "You had toast. You paid for a crustacean." }, // expensive
      { t: "Pay for exactly what you had", c: -23, j: 2, out: "You read the receipt out loud. Three people quietly thanked you." }, // fair
      { t: "Get \"sick\" and stay in bed", e: 10, j: -7, out: "They posted a group photo. You could see your chair." }, // skip
    ] }, // end brunch
    { id: "rain", t: "Sideways rain", s: "The sky has opened. A man on the corner is selling umbrellas, and the price rises as you watch.", not: "umbrella", scene: "rain", o: [ // rain
      { t: "Buy the $12 umbrella", c: -12, set: "umbrella", e: 1, out: "It is somehow still working. Treasure it." }, // useful later
      { t: "Run for it", p: 0.4, e: -4, j: 4, out: "You ran like a film star. Someone clapped.", bad: { e: -13, j: -4, out: "Your socks are a lake. You will have this cold until spring." } }, // gamble
      { t: "Hide in a bookstore", c: -16, j: 8, w: -3, out: "You left dry, late, and with a novel about loneliness." }, // pleasant
    ] }, // end rain
    { id: "rain2", need: "umbrella", scene: "rain", t: "It is raining again", s: "But you own an umbrella now. You are basically a landlord.", o: [ // reward for planning
      { t: "Stroll", j: 8, e: 2, out: "You walked past wet people and felt powerful." }, // enjoy
      { t: "Share it with a stranger", j: 11, w: 2, out: "They work on your floor. They told everyone you are lovely." }, // kind
    ] }, // end rain2
    { id: "mouse", t: "There is a mouse", s: "He is on the counter. He made eye contact. He pays no rent either.", not: "cat", scene: "mouse", o: [ // mouse
      { t: "Buy traps and steel wool", c: -21, j: -2, e: 3, out: "You sealed the hole behind the stove and felt like a contractor." }, // sensible
      { t: "Text the landlord", p: 0.25, j: 5, out: "Someone actually came. You took a photo as proof.", bad: { j: -6, e: -5, out: "He replied \"ok\" and nothing else, for ever." } }, // gamble
      { t: "Borrow a cat, permanently", c: -65, j: 16, set: "cat", out: "The shelter said his name is Invoice. The mouse has left the borough." }, // cat
    ] }, // end mouse
    { id: "cat1", need: "cat", t: "Invoice is staring at the wall", s: "It is 4 a.m. Your cat has been looking at one spot for an hour, and now he is singing.", o: [ // cat life
      { t: "Get up and play with him", e: -8, j: 8, out: "He attacked a sock. You both feel better." }, // attention
      { t: "Buy him the fancy food", c: -26, j: 7, e: 3, out: "He now eats better than you do." }, // money
      { t: "Put a pillow over your head", e: -3, j: -2, out: "He sat on the pillow." }, // ignore
    ] }, // end cat1
    { id: "cat2", need: "cat", t: "Invoice ate a hair tie", s: "He is fine. He is acting fine. The internet says he is not fine.", o: [ // vet
      { t: "Go to the vet", c: -110, j: 9, out: "He was fine. The vet called him \"dramatic\" and gave you a bill to match." }, // safe
      { t: "Call the free pet helpline first", e: -5, j: 2, out: "Forty minutes on hold. They told you what to watch for, and he passed it by morning." }, // careful and cheap
    ] }, // end cat2
    { id: "gym", t: "First month free", s: "A gym employee with perfect teeth says signing takes two minutes. Leaving, he does not mention.", not: "gym", o: [ // gym
      { t: "Sign up", c: -10, e: 9, j: 5, set: "gym", out: "You went once and used the massage chair." }, // trap
      { t: "Run in the park instead", e: -3, j: 8, out: "A pigeon outpaced you, but the sunset was free." }, // free
      { t: "Keep walking", e: 1, out: "You avoided eye contact with professional skill." }, // neutral
    ] }, // end gym
    { id: "gym2", need: "gym", t: "The gym has charged you $49", s: "To cancel, you must send a letter. By post. To Ohio.", o: [ // gym follow up
      { t: "Write to Ohio", c: -51, e: -4, j: 4, clear: "gym", out: "You bought a stamp for the first time in your life." }, // cancel
      { t: "Start actually going", c: -49, e: 12, j: 5, out: "Fine. You are a gym person now. Tell everyone." }, // use it
    ] }, // end gym2
    { id: "couch", when: "end", t: "Free couch on the curb", s: "It is velvet. It is green. It is suspiciously free.", not: "couch", o: [ // couch
      { t: "Carry it up five floors", e: -14, p: 0.65, j: 17, set: "couch", out: "Four strangers helped. This is the best city on earth.", bad: { c: -70, j: -9, out: "Bed bugs. You have learned what the word \"heat treatment\" costs." } }, // gamble
      { t: "Sit on it for a minute, then go", j: 4, e: 3, out: "A dog joined you. A perfect minute." }, // safe
    ] }, // end couch
    { id: "sublet", when: "end", need: "couch", t: "Someone wants to rent your couch", s: "A friend of a friend needs one night. He travels with a trombone.", o: [ // couch follow up
      { t: "Say yes for $60", c: 60, e: -7, p: 0.7, j: 3, out: "He played one quiet song and made pancakes.", bad: { j: -9, w: -4, out: "He practiced at 5 a.m. The neighbors know your name now." } }, // money
      { t: "Say no", e: 2, out: "The trombone found another home." }, // peace
    ] }, // end sublet
    { id: "deadline", when: "week", t: "\"Can you turn this around tonight?\"", s: "It is 5:58 p.m. Your manager has sent a file called FINAL_final_v7.", o: [ // overtime
      { t: "Stay until it is done", e: -15, w: 15, j: -5, out: "Dinner was a granola bar from someone else's drawer. It got noticed, though." }, // effort
      { t: "Promise it by 10 tomorrow", w: 6, e: -5, p: 0.75, out: "You delivered at 9:52 and looked effortless.", bad: { w: -9, e: -6, out: "The file had another file inside it. You were late." } }, // negotiate
      { t: "Pretend you already left", w: -13, e: 5, j: 3, out: "You left by the stairs. He was on the stairs." }, // avoid
    ] }, // end deadline
    { id: "present", when: "week", t: "You are presenting. Today.", s: "Your calendar has known for two weeks. You found out in the elevator.", o: [ // presentation
      { t: "Skip lunch and prepare", e: -9, w: 13, out: "Someone senior said \"great point\" and wrote it down." }, // prepare
      { t: "Wing it", p: 0.4, w: 16, j: 8, out: "You were electric. You remember none of it.", bad: { w: -13, j: -7, out: "You said \"synergy\" four times and then thanked the screen." } }, // gamble
      { t: "Buy the team good coffee first", c: -29, w: 9, j: 2, out: "Nobody criticizes a person holding a tray of coffee." }, // bribe
    ] }, // end present
    { id: "movie", when: "end", t: "A movie shoot has closed your street", s: "A person with a headset will not let you go home. A very famous coat walks past.", o: [ // movie
      { t: "Ask to be an extra", p: 0.35, c: 120, j: 14, e: -8, out: "You are Man Holding Bag. They paid you to hold a bag.", bad: { e: -9, j: 2, out: "Six hours. You were cut before they filmed you." } }, // gamble
      { t: "Raid the snack table", j: 9, e: 6, out: "You walked like you belonged. You have eleven granola bars." }, // free food
    ] }, // end movie
    { id: "date", when: "end", t: "A date in Brooklyn", s: "They picked a natural wine bar. The menu has no prices, which is a price.", o: [ // date
      { t: "Be generous and get the bill", c: -72, j: 17, e: -5, out: "You laughed until the bar closed. Worth it, probably." }, // expensive
      { t: "Suggest pizza and a walk", c: -10, j: 14, e: -3, out: "You walked a bridge at sunset for ten dollars. Unbeatable." }, // smart
      { t: "Cancel and do laundry", j: -7, e: 6, c: -6, out: "Your sheets are clean. Your phone is quiet." }, // skip
    ] }, // end date
    { id: "laundry", t: "You are out of clean everything", s: "You are wearing swimwear under your trousers. This cannot go on.", o: [ // laundry
      { t: "Drop it at the wash and fold", c: -27, e: 6, j: 4, out: "It came back folded into perfect bricks." }, // pay
      { t: "Do it yourself", c: -8, e: -7, out: "Someone removed your wet clothes and judged them." }, // work
      { t: "Buy a pack of socks and keep going", c: -13, j: -2, w: -4, out: "You have delayed the war, not ended it." }, // delay
    ] }, // end laundry
    { id: "phone", t: "Your phone fell", s: "Face down, onto the platform. You have not looked yet. For now, it is both broken and fine.", o: [ // phone
      { t: "Get it repaired properly", c: -89, j: 5, w: 3, out: "It looks new. Your account does not." }, // expensive
      { t: "Let the man at the kiosk do it", c: -42, p: 0.65, j: 5, out: "He fixed it in nine minutes while eating soup.", bad: { c: -42, j: -8, out: "It works, but only in portrait, and only in French." } }, // gamble
      { t: "Live with the cracks", j: -7, e: -1, out: "Every photo now looks like a crime scene." }, // free
    ] }, // end phone
    { id: "sale", when: "end", t: "Sample sale", s: "80 percent off. A woman is holding five coats and growling.", o: [ // shopping
      { t: "Buy the coat", c: -64, j: 12, w: 5, out: "You look employed. You look expensive. You are neither." }, // treat
      { t: "Try everything on, buy nothing", j: 5, e: -4, out: "For twenty minutes you were rich." }, // free fun
      { t: "Buy one and resell it", c: -64, e: -6, p: 0.6, j: 4, out: "Sold for $118 to a man in a parking lot.", bad: { j: -5, out: "The tag said \"replica\". It is yours now." }, gain: 118 }, // gamble
    ] }, // end sale
    { id: "babysit", t: "The neighbor needs a babysitter", s: "Three hours. The child is called Atlas, and he has his own business card.", o: [ // side job
      { t: "Say yes", c: 75, e: -13, p: 0.75, j: 3, out: "He taught you chess and called you \"promising\".", bad: { j: -7, out: "He interviewed you. You did not get the job." } }, // earn
      { t: "Say you are busy", e: 3, out: "You heard him negotiating through the wall." }, // rest
    ] }, // end babysit
    { id: "focus", when: "week", t: "Paid focus group", s: "$85 to give your opinion on yogurt for ninety minutes. It starts during work.", o: [ // side money
      { t: "Take a long lunch", c: 85, w: -9, e: -3, p: 0.8, out: "You used the word \"mouthfeel\" and nobody stopped you.", bad: { w: -10, out: "Your manager was in the focus group." } }, // earn with risk
      { t: "Be responsible", w: 4, out: "You worked hard and had no opinions about yogurt." }, // stay
    ] }, // end focus
    { id: "plasma", when: "end", t: "Sell your stuff", s: "Your closet will not close, and your account will not open.", o: [ // resale
      { t: "Haul it to the thrift store", c: 46, e: -8, out: "They took the shirt you were wearing. You said yes." }, // earn
      { t: "Host a stoop sale", e: -11, p: 0.6, c: 88, j: 9, out: "You sold a lamp to someone who called it \"important\".", bad: { c: 14, j: -3, out: "One sale. A child bought a spoon." } }, // gamble
      { t: "Keep it all", j: 3, out: "The jacket from 2019 stays. You will be that person again." }, // nothing
    ] }, // end plasma
    { id: "museum", when: "end", t: "Pay what you wish", s: "The museum lets you choose the price. The person at the desk is watching you choose.", o: [ // museum
      { t: "Pay $1 with confidence", c: -1, j: 10, e: -4, out: "You looked at one painting for so long that a guard sat down." }, // cheap joy
      { t: "Panic and pay $30", c: -30, j: 9, e: -4, out: "You saw a very old bowl. You own a part of it, emotionally." }, // pay
      { t: "Just use the bathroom", j: 2, e: 2, out: "The nicest bathroom in Manhattan. A true landmark." }, // practical
    ] }, // end museum
    { id: "ac", t: "The heat has two settings", s: "Off, and surface of the sun. The radiator is making the noise again.", o: [ // heat
      { t: "Sleep with the window open", p: 0.55, e: 5, out: "Cold air, hot room. Annoyingly perfect.", bad: { e: -9, j: -3, out: "A man below you sang until four. He knows one song." } }, // gamble
      { t: "Buy a fan", c: -28, e: 8, out: "It hums. You sleep. This is wealth." }, // pay
      { t: "Lie on the kitchen floor", e: -5, j: 3, out: "The tiles are cool, and you can hear the fridge thinking." }, // free
    ] }, // end ac
    { id: "bodega", t: "The bodega guy knows your order", s: "He started making your sandwich when you opened the door. This is the highest honor in New York.", o: [ // bodega
      { t: "Bacon, egg and cheese", c: -7, j: 11, e: 5, out: "He said \"see you tomorrow, boss\". You nearly cried." }, // joy
      { t: "Admit you are on a budget", j: 5, e: 3, p: 0.6, out: "He gave you a banana and said \"pay me when you're famous\".", bad: { c: -4, out: "He nodded with respect and sold you a roll with butter." } }, // honest
    ] }, // end bodega
    { id: "birthday", t: "It is somebody's birthday", s: "You met them once. The dinner is a set menu.", o: [ // birthday
      { t: "Go and be charming", c: -66, j: 10, w: 3, e: -6, out: "You sang loudly for a stranger named either Kayla or Kyle." }, // pay
      { t: "Arrive after dinner with a card", c: -6, j: 7, e: -4, out: "The most underrated move in this city." }, // smart
      { t: "Send a heart emoji", j: -4, e: 4, out: "They replied with a thumbs up. It is over." }, // skip
    ] }, // end birthday
    { id: "mom", t: "Mom is calling", s: "She wants to know if you are eating. You are looking at a cracker.", o: [ // family
      { t: "Tell her everything is great", j: 5, e: 2, out: "She knew. She always knows. She stayed on for an hour." }, // comfort
      { t: "Admit things are tight", c: 60, j: 4, out: "She sent $60 and a paragraph about vegetables." }, // help
      { t: "Let it ring", j: -8, e: 2, out: "She texted \"ok, love you\". You felt that in your spine." }, // avoid
    ] }, // end mom
    { id: "showtime", when: "week", t: "\"What time is it?\"", s: "SHOWTIME. A teenager is upside down, one inch from your face, holding a pole you needed.", scene: "train", o: [ // subway dancers
      { t: "Give him $5", c: -5, j: 9, out: "He did a flip just for you. Your commute has never been better." }, // enjoy
      { t: "Stare at the floor like a local", e: 2, j: 1, out: "Flawless. You have lived here for ten years, spiritually." }, // neutral
      { t: "Join in", e: -6, p: 0.3, j: 20, c: 11, out: "The car went wild. You made $11.", bad: { j: -5, e: -4, out: "Your coworker was filming." } }, // gamble
    ] }, // end showtime
    { id: "rat", t: "Pizza rat", s: "A rat is dragging a whole slice down the stairs. He is doing better than you.", scene: "train", o: [ // rat
      { t: "Post it", p: 0.45, j: 11, w: 2, out: "200,000 views. Your manager showed it to you.", bad: { j: 1, out: "Eleven likes. One was the rat's cousin." } }, // gamble
      { t: "Get your own slice", c: -4, j: 7, e: 4, out: "You ate it on the same stairs. Solidarity." }, // pizza
    ] }, // end rat
    { id: "network", when: "week", t: "Networking event", s: "There are name tags, tiny food, and a man who says he \"does crypto, but ethically\".", o: [ // networking
      { t: "Work the room", e: -10, w: 11, j: -2, out: "You got nine business cards and one useful one." }, // effort
      { t: "Work the buffet", e: 6, j: 6, out: "Fourteen spring rolls. That is dinner and breakfast." }, // food
      { t: "Go home", e: 6, w: -3, out: "You took off your shoes and achieved real growth." }, // rest
    ] }, // end network
    { id: "scooter", when: "week", t: "You are going to be late", s: "Eleven minutes to do a nineteen minute trip. There is one electric bike left, and its basket is full of soup.", o: [ // bike
      { t: "Take the soup bike", c: -8, p: 0.7, w: 6, j: 7, out: "You flew. You arrived glowing and only slightly souped.", bad: { c: -13, e: -8, j: -4, out: "The chain came off at a red light. A taxi driver gave a speech." } }, // gamble
      { t: "Call a car", c: -31, w: 4, out: "The driver took a shortcut through what felt like another state." }, // pay
      { t: "Accept being late", w: -8, j: 3, out: "You bought a banana. You took the scenic side of the street." }, // shrug
    ] }, // end scooter
    { id: "groceries", when: "end", t: "One bag of groceries", s: "The total is $61. The bag contains an onion.", o: [ // groceries
      { t: "Buy it and cook all week", c: -61, e: 13, j: 5, set: "cooked", out: "Soup for days. You are thriving, and you smell of garlic." }, // investment
      { t: "Ride to the cheap store", c: -32, e: 4, out: "Same onion, half the price, twice the stairs." }, // smart
      { t: "Instant noodles again", c: -6, e: -8, j: -4, out: "Your blood is now mostly broth." }, // cheap
    ] }, // end groceries
    { id: "leftover", need: "cooked", t: "You still have soup", s: "Past you made soup. Past you was a hero.", o: [ // reward
      { t: "Eat the soup", e: 9, j: 5, out: "Free dinner. You whispered \"thank you\" to yourself." }, // free food
      { t: "Trade it with your roommate", j: 7, e: 4, clear: "cooked", out: "One soup for one month of no leftover theft. A treaty was signed." }, // social
    ] }, // end leftover
    { id: "loud", t: "Upstairs is bowling", s: "It is midnight. They cannot actually be bowling. That was a strike, though.", o: [ // noise
      { t: "Go up and say something", p: 0.5, j: 8, e: 5, out: "They were bowling. They let you have a turn.", bad: { e: -8, j: -3, out: "They said sorry, then switched to tap dancing." } }, // gamble
      { t: "Buy good earplugs", c: -14, e: 8, out: "Silence. You heard your own heartbeat and it seemed fine." }, // pay
      { t: "Hit the ceiling with a broom", j: 4, e: -5, out: "You are now officially a New Yorker." }, // classic
    ] }, // end loud
    { id: "concert", when: "end", t: "Someone has an extra ticket", s: "Your favorite band. Tonight. Face value, which is also the price of a small horse.", o: [ // concert
      { t: "Go. You live once", c: -88, j: 24, e: -10, out: "You screamed every word next to a crying accountant." }, // splurge
      { t: "Listen from outside the venue", j: 11, e: -3, out: "Forty people had the same idea. It became a party." }, // free
      { t: "Stay in and save", j: -8, e: 6, out: "You watched it on other people's phones, on your phone." }, // skip
    ] }, // end concert
    { id: "wifi", when: "week", t: "The wifi is down", s: "You are working from home, except now you are only from home.", o: [ // wifi
      { t: "Camp in a cafe all day", c: -18, w: 5, j: 3, out: "Four coffees later you can see sound." }, // pay
      { t: "Work in the library", w: 6, e: -4, out: "Free, silent, beautiful. Why does anyone pay for offices?" }, // free
      { t: "Tell them you have no internet", w: -9, e: 8, j: 4, out: "You told them by email. They noticed." }, // lie
    ] }, // end wifi
    { id: "scam", t: "\"This is your bank\"", s: "A calm voice says your account is at risk. They need the code that was just texted to you.", o: [ // scam lesson
      { t: "Hang up and call the number on your card", j: 4, w: 2, out: "It was a scam. The real bank said you did everything right." }, // correct
      { t: "Read them the code", c: -140, j: -12, out: "It was not your bank. No real bank ever asks for that code." }, // wrong
      { t: "Keep them talking for an hour", e: -5, j: 12, out: "You told him about your childhood. He hung up on you." }, // funny
    ] }, // end scam
    { id: "bonus", when: "week", t: "They noticed you", s: "Your manager says there is a small spot bonus, or an extra day off. Your choice.", o: [ // good news
      { t: "Take the $90", c: 90, w: 2, out: "You looked at your balance and smiled with your whole face." }, // money
      { t: "Take the day off", e: 17, j: 10, out: "You sat in a park on a Tuesday, like a cat in a window." }, // rest
    ] }, // end bonus
    { id: "friend", when: "end", t: "Your friend is visiting", s: "They want to see \"the real New York\". They have brought a suitcase the size of your room.", o: [ // guest
      { t: "Do all the tourist things", c: -78, j: 14, e: -10, out: "You went up a tall building. Fine. It was amazing." }, // splurge
      { t: "Ferry, dumplings, long walk", c: -21, j: 15, e: -6, out: "The ferry goes right past the statue. They think you are a genius." }, // smart
      { t: "Give them a map and a key", e: 4, j: -5, out: "They had a great time and made better friends than you." }, // skip
    ] }, // end friend
  ]; // end of events

  const PAYDAY = { id: "pay", t: "Payday", s: "Your bank account has gone from a whisper to a normal speaking voice. What now?", scene: "pay", o: [ // days 12 and 26
    { t: "Move it all to rent money", j: -3, w: 2, out: "You looked at the number, then closed the app before you could love it." }, // disciplined
    { t: "One nice dinner. Just one", c: -45, j: 13, e: 5, out: "Tablecloth. Candle. You said \"still or sparkling\" back to the waiter." }, // treat
    { t: "Treat the whole apartment", c: -85, j: 18, w: 0, e: 4, out: "You are the most popular person on the fourth floor." }, // big treat
  ] }; // end of payday

  const api = { EVENTS, PAYDAY }; // the public data
  if (typeof module !== "undefined" && module.exports) module.exports = api; // share with Node
  else root.RentContent = api; // share with the browser
})(typeof self !== "undefined" ? self : this); // work in both places
