# Amharic for kleverkuche.com (2026-12-04). Written by Claude for the owner; TO BE CHECKED BY THE OFFICE before
# the site goes live (the owner's condition). Keys are the English runs exactly as tools/build_site.py finds them
# (white space collapsed); the build fails while any run is missing. Terms used throughout:
#   ኩሽና kitchen · የልብስ ቁም ሳጥን wardrobe · የልብስ ክፍል walk-in closet · ካቢኔት cabinet · መሳቢያ drawer · በር door
#   እጀታ handle · ወርክሾፕ workshop · የልኬት ጉብኝት measured visit · ግምታዊ ዋጋ estimate · ፕሮፎርማ proforma
#   የቦርድ ቀለም board colour · ፊት (የፊት ገጽ) fronts · አካል body · የግድግዳ / የታች / ረጃጅም ካቢኔቶች wall / base / tall units
PAGES = {
    # ---- numbers, small words
    '0 cabinets': '0 ካቢኔቶች', '1 washer': '1 ማጠቢያ ማሽን', '25 cabinets': '25 ካቢኔቶች', '28 cabinets': '28 ካቢኔቶች',
    '37 cabinets': '37 ካቢኔቶች', '60 cabinets': '60 ካቢኔቶች', '64 cabinets': '64 ካቢኔቶች',
    '3D design': 'የ3D ዲዛይን', 'About': 'ወደ', 'Accent': 'ተጨማሪ ቀለም', 'All': 'ሁሉም', 'Board': 'ቦርድ', 'Bodies': 'የካቢኔት አካሎች',
    'Body': 'አካል', 'Call': 'ይደውሉ', 'Close': 'ዝጋ', 'Contact': 'ያግኙን', 'Corner': 'ጥግ', 'Corner unit': 'የጥግ ካቢኔት',
    'Delivery': 'ማድረስ', 'Designed': 'በልክዎ', 'Doors': 'በሮች', 'Drawers': 'መሳቢያዎች', 'Email': 'ኢሜል', 'Evening': 'ምሽት',
    'Fittings': 'መገጣጠሚያዎች', 'Fronts': 'የፊት ገጾች', 'Height': 'ቁመት', 'High gloss': 'አንጸባራቂ', 'Inside': 'ውስጥ',
    'Installation': 'መግጠም', 'Kitchen': 'ኩሽና', 'Kitchens': 'ኩሽናዎች', 'Laundry': 'የልብስ ማጠቢያ ክፍል', 'Light': 'መብራት',
    'Linen': 'ሊነን', 'Machines': 'ማሽኖች', 'Main': 'ዋና ማውጫ', 'Materials': 'ቁሳቁሶች', 'Menu': 'ማውጫ', 'None': 'የለም',
    'Office': 'ቢሮ', 'Phone': 'ስልክ', 'Questions': 'ጥያቄዎች', 'Room': 'ክፍል', 'Rooms': 'ክፍሎች', 'Shape': 'ቅርጽ',
    'Shelving': 'መደርደሪያዎች', 'Stacked': 'ተደራርበው', 'Stone': 'ድንጋይ', 'Straight': 'ቀጥታ', 'Visit': 'አድራሻ', 'Wall': 'ግድግዳ',
    'Wall A': 'ግድግዳ ሀ', 'Wall B': 'ግድግዳ ለ', 'Wall C': 'ግድግዳ ሐ', 'Wardrobe': 'የልብስ ቁም ሳጥን', 'Wardrobes': 'የልብስ ቁም ሳጥኖች',
    'Pages': 'ገጾች', 'Width': 'ስፋት', 'Wood': 'እንጨት', 'Super Matt': 'ሱፐር ማት', 'fewer': 'ቀንስ', 'more': 'ጨምር', 'kitchen': 'ኩሽና',
    'L-shape': 'ኤል ቅርጽ', 'U-shape': 'ዩ ቅርጽ', 'Under the doors': 'ከበሮቹ ስር', 'Washer + dryer': 'ማጠቢያ + ማድረቂያ',
    'Wood-look': 'የእንጨት መልክ', 'Stone-look': 'የድንጋይ መልክ', 'Linen-look': 'የሊነን መልክ', 'High gloss UV': 'አንጸባራቂ UV',
    'TV unit': 'የቲቪ ካቢኔት', 'TV units': 'የቲቪ ካቢኔቶች', 'TV wall': 'የቲቪ ግድግዳ', 'Walk-in closet': 'የልብስ ክፍል',
    'Walk-in closets': 'የልብስ ክፍሎች', 'Open shelves': 'ክፍት መደርደሪያዎች', 'Tall units': 'ረጃጅም ካቢኔቶች',
    'Glass doors': 'የመስታወት በሮች', 'Aluminium glass': 'የአሉሚኒየም መስታወት', 'Blind corner': 'የተዘጋ ጥግ (ብላይንድ)',
    'L corner unit': 'የኤል ጥግ ካቢኔት', 'Sink unit': 'የሲንክ ካቢኔት', 'Oven in a base unit': 'ኦቨን በታች ካቢኔት ውስጥ',
    'Wall units above': 'ከላይ የግድግዳ ካቢኔቶች', 'Drawer units': 'የመሳቢያ ካቢኔቶች', 'Drawers in each': 'በእያንዳንዱ ያሉ መሳቢያዎች',
    'Drawers in each module': 'በእያንዳንዱ ክፍል ያሉ መሳቢያዎች', 'Drawers in each unit': 'በእያንዳንዱ ካቢኔት ያሉ መሳቢያዎች',
    'In each module': 'በእያንዳንዱ ክፍል', 'Glass-door wall units': 'የመስታወት በር ያላቸው የግድግዳ ካቢኔቶች', 'TV unit fronts': 'የቲቪ ካቢኔት ፊቶች',
    'Previous room': 'ያለፈው ክፍል', 'Next room': 'ቀጣዩ ክፍል', 'Rooms of this job': 'የዚህ ስራ ክፍሎች',
    'Real rooms': 'እውነተኛ ስራዎች', 'Live 3D': 'ቀጥታ 3D', 'Plan your room': 'ክፍልዎን ይንደፉ', 'What we make': 'የምንሰራው',
    'How we work': 'አሰራራችን', 'Why Klever': 'ለምን ክሌቨር', 'Book a visit': 'ጉብኝት ይያዙ', 'Book a measured visit': 'የልኬት ጉብኝት ይያዙ',
    'Skip to content': 'ወደ ይዘቱ ይዝለሉ', 'Klever Küche, home': 'ክሌቨር ኩሽና፣ መነሻ ገጽ', 'Klever Küche · Addis Ababa': 'ክሌቨር ኩሽና · አዲስ አበባ',
    'Call 0963 999 992': 'ወደ 0963 999 992 ይደውሉ', 'Open Telegram': 'ቴሌግራም ይክፈቱ', 'Open all': 'ሁሉንም ክፈት', 'Open the doors': 'በሮቹን ክፈት',
    'Building the room…': 'ክፍሉ እየተገነባ ነው…', 'Drag to turn · pinch to zoom': 'ለማዞር ይጎትቱ · ለማቅረብ በሁለት ጣት ይጫኑ',
    'Drag to turn · tap a cabinet to change it': 'ለማዞር ይጎትቱ · ለመቀየር ካቢኔቱን ይንኩ',
    'Drag to turn · tap a door or a drawer': 'ለማዞር ይጎትቱ · በር ወይም መሳቢያ ይንኩ',
    # ---- sub-cities
    'Addis Ketema': 'አዲስ ከተማ', 'Akaky Kaliti': 'አቃቂ ቃሊቲ', 'Arada': 'አራዳ', 'Bole': 'ቦሌ', 'Gulele': 'ጉለሌ', 'Kirkos': 'ቂርቆስ',
    'Kolfe Keranio': 'ኮልፌ ቀራኒዮ', 'Lemi Kura': 'ለሚ ኩራ', 'Lideta': 'ልደታ', 'Nifas Silk-Lafto': 'ንፋስ ስልክ ላፍቶ', 'Yeka': 'የካ',
    'Choose the sub-city': 'ክፍለ ከተማውን ይምረጡ', 'Where in Addis Ababa': 'በአዲስ አበባ የት ነው?',
    # ---- titles and meta
    'Klever Küche | Kitchens, wardrobes &amp; closets made to measure in Addis Ababa': 'ክሌቨር ኩሽና | በአዲስ አበባ በልክ የሚሰሩ ኩሽናዎች፣ የልብስ ቁም ሳጥኖች እና የልብስ ክፍሎች',
    'Klever Küche designs kitchens, wardrobes, walk-in closets and TV units in 3D, builds them in its own workshop and installs them in Addis Ababa. Walk through a Klever home in live 3D and book a measured visit.':
        'ክሌቨር ኩሽና ኩሽናዎችን፣ የልብስ ቁም ሳጥኖችን፣ የልብስ ክፍሎችን እና የቲቪ ካቢኔቶችን በ3D ይነድፋል፣ በራሱ ወርክሾፕ ይሰራል፣ በአዲስ አበባ ይገጥማል። የክሌቨር ቤትን በቀጥታ 3D ይጎብኙ፣ የልኬት ጉብኝት ይያዙ።',
    'Klever Küche | Designed to measure. Built to last.': 'ክሌቨር ኩሽና | በልክዎ የተነደፈ። ለዘለቄታ የተሰራ።',
    'Kitchens, wardrobes, walk-in closets and TV units, designed in 3D, built in our own workshop and installed in Addis Ababa.':
        'ኩሽናዎች፣ የልብስ ቁም ሳጥኖች፣ የልብስ ክፍሎች እና የቲቪ ካቢኔቶች፤ በ3D ተነድፈው፣ በራሳችን ወርክሾፕ ተሰርተው፣ በአዲስ አበባ ይገጠማሉ።',
    'Plan your room in 3D | Klever Küche, Addis Ababa': 'ክፍልዎን በ3D ይንደፉ | ክሌቨር ኩሽና፣ አዲስ አበባ',
    'Plan your room in 3D | Klever Küche': 'ክፍልዎን በ3D ይንደፉ | ክሌቨር ኩሽና',
    'Type your wall sizes and see your kitchen, wardrobe, closet or TV unit in 3D, built from real Klever cabinets in real Klever board colours. Leave your phone number for an estimate and a measured visit in Addis Ababa.':
        'የግድግዳዎን ልኬት ያስገቡ፤ ኩሽናዎን፣ የልብስ ቁም ሳጥንዎን፣ የልብስ ክፍልዎን ወይም የቲቪ ካቢኔትዎን ከእውነተኛ የክሌቨር ካቢኔቶች እና የቦርድ ቀለሞች በ3D ይመልከቱ። ለግምታዊ ዋጋ እና በአዲስ አበባ ለልኬት ጉብኝት ስልክዎን ይተዉ።',
    'Your walls, real Klever cabinets, real board colours, in 3D. Then an estimate and a measured visit.':
        'የእርስዎ ግድግዳዎች፣ እውነተኛ የክሌቨር ካቢኔቶች፣ እውነተኛ የቦርድ ቀለሞች፣ በ3D። ከዚያም ግምታዊ ዋጋ እና የልኬት ጉብኝት።',
    'Real Klever rooms in 3D | Klever Küche, Addis Ababa': 'እውነተኛ የክሌቨር ስራዎች በ3D | ክሌቨር ኩሽና፣ አዲስ አበባ',
    'Real Klever rooms in 3D | Klever Küche': 'እውነተኛ የክሌቨር ስራዎች በ3D | ክሌቨር ኩሽና',
    'Real kitchens and wardrobes Klever Küche designed and built for homes in Addis Ababa, in the same live 3D our clients see before they sign. Names and prices left out.':
        'ክሌቨር ኩሽና በአዲስ አበባ ላሉ ቤቶች የነደፋቸውና የሰራቸው እውነተኛ ኩሽናዎችና የልብስ ቁም ሳጥኖች፣ ደንበኞቻችን ከመፈረማቸው በፊት በሚያዩት ተመሳሳይ ቀጥታ 3D። ስሞችና ዋጋዎች አልተካተቱም።',
    'Real designs for real homes in Addis Ababa, in live 3D.': 'በአዲስ አበባ ላሉ እውነተኛ ቤቶች እውነተኛ ዲዛይኖች፣ በቀጥታ 3D።',
    'Kitchens made to measure in Addis Ababa | Klever Küche': 'በአዲስ አበባ በልክ የሚሰሩ ኩሽናዎች | ክሌቨር ኩሽና',
    'Wardrobes made to measure in Addis Ababa | Klever Küche': 'በአዲስ አበባ በልክ የሚሰሩ የልብስ ቁም ሳጥኖች | ክሌቨር ኩሽና',
    'Walk-in closets in Addis Ababa | Klever Küche': 'የልብስ ክፍሎች በአዲስ አበባ | ክሌቨር ኩሽና',
    'TV units and media walls in Addis Ababa | Klever Küche': 'የቲቪ ካቢኔቶችና የሚዲያ ግድግዳዎች በአዲስ አበባ | ክሌቨር ኩሽና',
    'Board colours | Klever Küche, Addis Ababa': 'የቦርድ ቀለሞች | ክሌቨር ኩሽና፣ አዲስ አበባ',
    'Straight, L, U and island kitchens designed in 3D around your walls, built in the Klever workshop and installed by our team in Addis Ababa. Plan yours in 3D and get an estimate.':
        'ቀጥታ፣ ኤል፣ ዩ እና ደሴት ያላቸው ኩሽናዎች፣ በግድግዳዎ ዙሪያ በ3D ተነድፈው፣ በክሌቨር ወርክሾፕ ተሰርተው በቡድናችን በአዲስ አበባ ይገጠማሉ። የእርስዎን በ3D ይንደፉ፣ ግምታዊ ዋጋ ያግኙ።',
    'Wall-to-wall wardrobes with hinged or aluminium-glass doors, inner drawers, top boxes to the ceiling, planned inside to the last rail. Plan yours in 3D.':
        'ከግድግዳ እስከ ግድግዳ የልብስ ቁም ሳጥኖች፣ ተከፋች ወይም የአሉሚኒየም መስታወት በሮች፣ የውስጥ መሳቢያዎች፣ እስከ ጣሪያ የላይ ሳጥኖች፣ ውስጡ እስከ መጨረሻው ዘንግ የታቀደ። የእርስዎን በ3D ይንደፉ።',
    'Walk-in closets planned as one system: open hanging, shelves, shoe and bag display, glass doors, a drawer island and LED light. Designed in 3D, built and installed by Klever.':
        'እንደ አንድ ስርዓት የታቀዱ የልብስ ክፍሎች፦ ክፍት መስቀያ፣ መደርደሪያዎች፣ የጫማና የቦርሳ ማሳያ፣ የመስታወት በሮች፣ የመሳቢያ ደሴት እና የLED መብራት። በ3D ተነድፎ በክሌቨር ይሰራል፣ ይገጠማል።',
    'Wall-hung TV units and media walls with louver panels, shelving, LED light and hidden cable paths, made to measure by Klever in Addis Ababa.':
        'ግድግዳ ላይ የሚሰቀሉ የቲቪ ካቢኔቶችና የሚዲያ ግድግዳዎች፣ ከሉቨር ፓነሎች፣ መደርደሪያዎች፣ የLED መብራት እና የተደበቀ የኬብል መንገድ ጋር፣ በክሌቨር በአዲስ አበባ በልክ ይሰራሉ።',
    'Every board colour Klever Küche builds with: Super Matt, high gloss UV, wood, stone and linen looks, each with its Klever code.':
        'ክሌቨር ኩሽና የሚሰራባቸው ሁሉም የቦርድ ቀለሞች፦ ሱፐር ማት፣ አንጸባራቂ UV፣ የእንጨት፣ የድንጋይ እና የሊነን መልክ፣ እያንዳንዳቸው በክሌቨር ኮዳቸው።',
    # ---- home: hero, facts, marquee
    'to measure.': 'ተነድፎ፣', '<em>Built to last.</em>': '<em>ለዘለቄታ ተሰርቶ።</em>',
    'Designed to measure. Built to last.': 'በልክዎ የተነደፈ። ለዘለቄታ የተሰራ።',
    'Kitchens, wardrobes, walk-in closets and TV units, designed in 3D, built in our own workshop and installed by our own team in Addis Ababa.':
        'ኩሽናዎች፣ የልብስ ቁም ሳጥኖች፣ የልብስ ክፍሎች እና የቲቪ ካቢኔቶች፤ በ3D ተነድፈው፣ በራሳችን ወርክሾፕ ተሰርተው፣ በራሳችን ቡድን በአዲስ አበባ ይገጠማሉ።',
    'Plan your room in 3D': 'ክፍልዎን በ3D ይንደፉ', 'every room approved in 3D before production': 'እያንዳንዱ ክፍል ከመመረቱ በፊት በ3D ይጸድቃል',
    'cabinet designs in our catalogue': 'የካቢኔት ዲዛይኖች በካታሎጋችን', 'board colours and finishes': 'የቦርድ ቀለሞችና አጨራረሶች',
    '<b>1 team</b>': '<b>1 ቡድን</b>', 'measures, designs, builds and installs': 'ይለካል፣ ይነድፋል፣ ይሰራል፣ ይገጥማል',
    'Home offices': 'የቤት ቢሮዎች', 'Bathrooms &amp; laundry': 'መታጠቢያ ቤትና የልብስ ማጠቢያ',
    # ---- home: live 3D
    'Live 3D · real Klever cabinets': 'ቀጥታ 3D · እውነተኛ የክሌቨር ካቢኔቶች', 'Walk through<br>a <em>Klever</em> home.': 'የ<em>ክሌቨር</em> ቤትን<br>ይጎብኙ።',
    'Pick a room, turn it, walk inside it. Paint it in our real board colours and tap any door or drawer to open it. Every cabinet here is from the Klever catalogue.':
        'ክፍል ይምረጡ፣ ያዙሩት፣ ውስጡ ይግቡ። በእውነተኛ የቦርድ ቀለሞቻችን ይቀቡት፤ ማንኛውንም በር ወይም መሳቢያ ነክተው ይክፈቱ። እዚህ ያሉ ሁሉም ካቢኔቶች ከክሌቨር ካታሎግ ናቸው።',
    'Live 3D room made of Klever cabinets. Drag to turn, tap a door or a drawer to open it.': 'ከክሌቨር ካቢኔቶች የተሰራ ቀጥታ 3D ክፍል። ለማዞር ይጎትቱ፣ ለመክፈት በር ወይም መሳቢያ ይንኩ።',
    'A Klever kitchen drawn in 3D': 'በ3D የተሳለ የክሌቨር ኩሽና', 'What to paint': 'ምኑን ይቀቡ', 'Klever board colours': 'የክሌቨር የቦርድ ቀለሞች',
    'Plan your own': 'የራስዎን ይንደፉ',
    'We bring the real board samples to your visit: a screen never shows a colour exactly.': 'በጉብኝቱ ቀን እውነተኛ የቦርድ ናሙናዎችን እናመጣለን፤ ስክሪን ቀለምን በትክክል አያሳይም።',
    "Codes are Klever's own board codes (for example KKSM-04). Tell us the code and we know the board.": 'ኮዶቹ የክሌቨር የራሱ የቦርድ ኮዶች ናቸው (ለምሳሌ KKSM-04)። ኮዱን ይንገሩን፤ ቦርዱን እናውቃለን።',
    # ---- home: what we make
    'One workshop.<br><em>Every room.</em>': 'አንድ ወርክሾፕ።<br><em>ለሁሉም ክፍል።</em>',
    'From the kitchen to the bedroom, every piece is drawn for your walls, cut in our workshop and fitted by the team that measured it.':
        'ከኩሽና እስከ መኝታ ቤት፣ እያንዳንዱ ክፍል ለግድግዳዎ ይሳላል፣ በወርክሾፓችን ይቆረጣል፣ በለካው ቡድን ይገጠማል።',
    'A bright Klever kitchen with an island and wood tall units': 'ደሴትና የእንጨት ረጃጅም ካቢኔቶች ያሉት ብሩህ የክሌቨር ኩሽና',
    'Straight, L-shaped, U-shaped and island kitchens. Tall pantry and appliance units, corner solutions and drawers in every size, with or without handles.':
        'ቀጥታ፣ ኤል ቅርጽ፣ ዩ ቅርጽ እና ደሴት ያላቸው ኩሽናዎች። ረጃጅም የምግብ ማከማቻና የዕቃ ካቢኔቶች፣ የጥግ መፍትሄዎች እና በሁሉም መጠን መሳቢያዎች፣ በእጀታ ወይም ያለ እጀታ።',
    'A wardrobe wall with a lit aluminium-glass centre': 'መሃሉ የበራ የአሉሚኒየም መስታወት ያለው የልብስ ቁም ሳጥን ግድግዳ',
    'Wall-to-wall wardrobes with hinged, sliding or aluminium-glass doors. Hanging space, shelves, drawers, shoe, tie and trouser racks planned inside.':
        'ከግድግዳ እስከ ግድግዳ የልብስ ቁም ሳጥኖች፣ ተከፋች፣ ተንሸራታች ወይም የአሉሚኒየም መስታወት በሮች ያሏቸው። መስቀያ፣ መደርደሪያ፣ መሳቢያ፣ የጫማ፣ የክራቫትና የሱሪ መስቀያዎች በውስጡ ይታቀዳሉ።',
    'A walk-in closet with a glass-top drawer island': 'የመስታወት አናት ያለው የመሳቢያ ደሴት ያለበት የልብስ ክፍል',
    'Open hanging zones, drawer islands, shoe and bag display, glass doors and LED lighting, planned as one system.':
        'ክፍት መስቀያዎች፣ የመሳቢያ ደሴቶች፣ የጫማና የቦርሳ ማሳያ፣ የመስታወት በሮች እና የLED መብራት፣ እንደ አንድ ስርዓት የታቀዱ።',
    'A TV wall with wood slats and a wall-hung unit': 'የእንጨት ስትሪፖችና ግድግዳ ላይ የተሰቀለ ካቢኔት ያለው የቲቪ ግድግዳ',
    'TV units &amp; living': 'የቲቪ ካቢኔቶችና ሳሎን', 'TV units & living': 'የቲቪ ካቢኔቶችና ሳሎን',
    'Wall-hung TV units and media walls with panelling, louver slats, shelving, LED light and hidden cable paths.':
        'ግድግዳ ላይ የሚሰቀሉ የቲቪ ካቢኔቶችና የሚዲያ ግድግዳዎች፣ ከፓነል፣ ከሉቨር ስትሪፖች፣ ከመደርደሪያዎች፣ ከLED መብራት እና ከተደበቀ የኬብል መንገድ ጋር።',
    'A home office storage wall in olive green': 'የወይራ አረንጓዴ ቀለም ያለው የቤት ቢሮ ማከማቻ ግድግዳ',
    'Office &amp; home office': 'ቢሮና የቤት ቢሮ', 'Desks, storage walls, shelving and office kitchens, for homes and for businesses.': 'ጠረጴዛዎች፣ የማከማቻ ግድግዳዎች፣ መደርደሪያዎች እና የቢሮ ኩሽናዎች፣ ለቤትና ለንግድ ድርጅቶች።',
    'A wall-hung bathroom vanity with a round mirror': 'ክብ መስታወት ያለው ግድግዳ ላይ የተሰቀለ የመታጠቢያ ቤት ካቢኔት',
    'Bathroom, laundry &amp; storage': 'መታጠቢያ ቤት፣ የልብስ ማጠቢያና ማከማቻ',
    'Vanities, laundry housings for washer and dryer, pull-out pantries, entry and shoe cabinets.': 'የመታጠቢያ ቤት ካቢኔቶች፣ ለማጠቢያና ለማድረቂያ ማሽን ማስቀመጫዎች፣ የሚሳቡ የምግብ ማከማቻዎች፣ የመግቢያና የጫማ ካቢኔቶች።',
    '<b>We also handle</b>': '<b>በተጨማሪም እናከናውናለን</b>', 'Site measurement': 'የቦታ ልኬት', 'Removal of the old kitchen': 'የድሮውን ኩሽና ማንሳት',
    # ---- home: real rooms strip
    'Real Klever rooms': 'እውነተኛ የክሌቨር ስራዎች', 'Made for real homes <em>in Addis.</em>': 'ለእውነተኛ ቤቶች <em>በአዲስ አበባ የተሰሩ።</em>',
    'Real orders, in the same live 3D our clients see on their phone before they sign. Names and prices left out.': 'እውነተኛ ትዕዛዞች፣ ደንበኞቻችን ከመፈረማቸው በፊት በስልካቸው በሚያዩት ተመሳሳይ ቀጥታ 3D። ስሞችና ዋጋዎች አልተካተቱም።',
    'Walk through them in 3D': 'በ3D ውስጣቸው ይግቡ', 'Walk inside': 'ወደ ውስጥ ግባ', 'Hide walls': 'ግድግዳዎቹን ደብቅ', 'Reset view': 'እይታውን መልስ',
    'U-shaped kitchen with tall units, a real Klever order in 3D': 'ረጃጅም ካቢኔቶች ያሉት ዩ ቅርጽ ኩሽና፣ እውነተኛ የክሌቨር ትዕዛዝ በ3D',
    '<b>U-shaped kitchen with tall units</b>': '<b>ረጃጅም ካቢኔቶች ያሉት ዩ ቅርጽ ኩሽና</b>',
    'Kitchen with an island and a fridge wall, a real Klever order in 3D': 'ደሴትና የፍሪጅ ግድግዳ ያለው ኩሽና፣ እውነተኛ የክሌቨር ትዕዛዝ በ3D',
    '<b>Kitchen with an island and a fridge wall</b>': '<b>ደሴትና የፍሪጅ ግድግዳ ያለው ኩሽና</b>',
    'L-shaped kitchen and a wardrobe, a real Klever order in 3D': 'ኤል ቅርጽ ኩሽናና የልብስ ቁም ሳጥን፣ እውነተኛ የክሌቨር ትዕዛዝ በ3D',
    '<b>L-shaped kitchen and a wardrobe</b>': '<b>ኤል ቅርጽ ኩሽናና የልብስ ቁም ሳጥን</b>',
    'Wardrobes for a family home, a real Klever order in 3D': 'ለቤተሰብ ቤት የልብስ ቁም ሳጥኖች፣ እውነተኛ የክሌቨር ትዕዛዝ በ3D',
    '<b>Wardrobes for a family home</b>': '<b>ለቤተሰብ ቤት የልብስ ቁም ሳጥኖች</b>',
    'Kitchen with an island, glass wall units and wardrobes, a real Klever order in 3D': 'ደሴት፣ የመስታወት ግድግዳ ካቢኔቶችና የልብስ ቁም ሳጥኖች ያሉት ኩሽና፣ እውነተኛ የክሌቨር ትዕዛዝ በ3D',
    '<b>Kitchen with an island, glass wall units and wardrobes</b>': '<b>ደሴት፣ የመስታወት ግድግዳ ካቢኔቶችና የልብስ ቁም ሳጥኖች ያሉት ኩሽና</b>',
    'A whole home: kitchen, wardrobes, storage, a real Klever order in 3D': 'ሙሉ ቤት፦ ኩሽና፣ የልብስ ቁም ሳጥኖች፣ ማከማቻ፣ እውነተኛ የክሌቨር ትዕዛዝ በ3D',
    '<b>A whole home: kitchen, wardrobes, storage</b>': '<b>ሙሉ ቤት፦ ኩሽና፣ የልብስ ቁም ሳጥኖች፣ ማከማቻ</b>',
    # ---- home: details film
    'A hand opening a handleless drawer by its finger channel': 'እጀታ የሌለውን መሳቢያ በጣት መያዣው የሚከፍት እጅ', 'Details you feel every day': 'በየቀኑ የሚሰማዎት ጥራት',
    'Soft-close.<br><em>Every time.</em>': 'በዝግታ ይዘጋል።<br><em>ሁልጊዜም።</em>', '<b>Handleless or with handles</b>': '<b>ያለ እጀታ ወይም በእጀታ</b>',
    'A finger channel or push-to-open; the HDB handle, slim bars or knobs.': 'የጣት መያዣ ወይም ገፍቶ መክፈቻ፤ የHDB እጀታ፣ ቀጭን ዘንጎች ወይም ቁልፎች።',
    '<b>Soft-close hinges and runners</b>': '<b>በዝግታ የሚዘጉ ማጠፊያዎችና ሀዲዶች</b>', '<b>Planned inside</b>': '<b>ውስጡ የታቀደ</b>',
    'Inner drawers, cutlery trays, wine racks, shoe pull-outs, tie and trouser racks, hidden safes.': 'የውስጥ መሳቢያዎች፣ የማንኪያ ትሪዎች፣ የወይን መደርደሪያዎች፣ የሚሳቡ የጫማ መደርደሪያዎች፣ የክራቫትና የሱሪ መስቀያዎች፣ የተደበቁ ካዝናዎች።',
    '<b>Light where you need it</b>': '<b>መብራት በሚያስፈልግበት ቦታ</b>',
    'LED in shelves and under wall units, glass shelves, aluminium-frame glass doors.': 'በመደርደሪያዎችና ከግድግዳ ካቢኔቶች ስር LED፣ የመስታወት መደርደሪያዎች፣ የአሉሚኒየም ፍሬም የመስታወት በሮች።',
    # ---- home: process
    'Clear stages.<br><em>No guesswork.</em>': 'ግልጽ ደረጃዎች።<br><em>ግምት የለም።</em>', 'Clear stages. <em>No guesswork.</em>': 'ግልጽ ደረጃዎች። <em>ግምት የለም።</em>',
    'You see your room in 3D and its price cabinet by cabinet before a single board is cut. What you approve is what we build.':
        'አንድም ቦርድ ከመቆረጡ በፊት ክፍልዎን በ3D፣ ዋጋውንም ካቢኔት በካቢኔት ያያሉ። ያጸደቁትን ነው የምንሰራው።',
    "A tape measure and board samples on a designer's desk": 'በዲዛይነር ጠረጴዛ ላይ ሜትርና የቦርድ ናሙናዎች', 'Visit &amp; measure': 'ጉብኝትና ልኬት',
    'We visit the site, measure every wall, window and pipe, and listen to how the room needs to work.': 'ቦታውን እንጎበኛለን፣ እያንዳንዱን ግድግዳ፣ መስኮትና ቱቦ እንለካለን፣ ክፍሉ እንዴት መስራት እንዳለበት እናዳምጣለን።',
    'A kitchen drawn in 3D': 'በ3D የተሳለ ኩሽና', 'The room is drawn in 3D with its cabinets, colours and handles. You see it before anything is cut.':
        'ክፍሉ ከካቢኔቶቹ፣ ከቀለሞቹና ከእጀታዎቹ ጋር በ3D ይሳላል። ምንም ከመቆረጡ በፊት ያዩታል።',
    'Proforma · Kitchen': 'ፕሮፎርማ · ኩሽና', 'Base cabinet · 2 doors': 'የታች ካቢኔት · 2 በሮች', 'Drawer unit · 3 drawers': 'የመሳቢያ ካቢኔት · 3 መሳቢያዎች',
    'Tall pantry unit': 'ረጅም የምግብ ማከማቻ ካቢኔት', 'Every cabinet, its own price': 'እያንዳንዱ ካቢኔት፣ የራሱ ዋጋ', 'Clear proforma': 'ግልጽ ፕሮፎርማ',
    'A picture and a price for every cabinet, so you can add or remove one and know the difference.': 'ለእያንዳንዱ ካቢኔት ምስልና ዋጋ፤ አንዱን ቢጨምሩ ወይም ቢቀንሱ ልዩነቱን ያውቃሉ።',
    'Approve on your phone': 'በስልክዎ ያጽድቁ', 'You get a link to your room in 3D: turn it, open the doors, read the price and sign.': 'የክፍልዎን 3D ሊንክ ያገኛሉ፦ ያዙሩት፣ በሮቹን ይክፈቱ፣ ዋጋውን ያንብቡ፣ ይፈርሙ።',
    'A board being cut on a panel saw in the Klever workshop': 'በክሌቨር ወርክሾፕ በፓነል መጋዝ የሚቆረጥ ቦርድ', 'Workshop build': 'በወርክሾፕ መስራት',
    'Every part is cut from the approved drawing, edged, labelled with its own code and checked.': 'እያንዳንዱ ክፍል ከጸደቀው ስዕል ይቆረጣል፣ ጠርዙ ይለጠፋል፣ በራሱ ኮድ ይለጠፋል፣ ይፈተሻል።',
    'A fitter adjusting a hinge with a level on the shelf': 'በመደርደሪያው ላይ ሌቭል አስቀምጦ ማጠፊያ የሚያስተካክል ገጣሚ', 'Install &amp; hand over': 'መግጠምና ማስረከብ',
    'Our team installs, levels and adjusts every door and drawer, cleans up and hands the room over.': 'ቡድናችን ይገጥማል፣ ያስተካክላል፣ እያንዳንዱን በርና መሳቢያ ያስተካክላል፣ ያጸዳል፣ ክፍሉን ያስረክባል።',
    # ---- home: materials
    'Klever board samples, handles, hinges and edge tape': 'የክሌቨር የቦርድ ናሙናዎች፣ እጀታዎች፣ ማጠፊያዎችና የጠርዝ ቴፕ', 'Materials &amp; fittings': 'ቁሳቁሶችና መገጣጠሚያዎች',
    'Finishes with depth,<br><em>fittings that last.</em>': 'ጥልቀት ያላቸው አጨራረሶች፣<br><em>የሚቆዩ መገጣጠሚያዎች።</em>',
    'Super Matt and UV-finished MDF fronts': 'ሱፐር ማትና UV የተጠናቀቁ የMDF የፊት ገጾች', 'More than 60 colours, plain and wood-look': 'ከ60 በላይ ቀለሞች፣ ሜዳና የእንጨት መልክ',
    'Two-tone: one colour for the body, another for the fronts': 'ባለሁለት ቀለም፦ አንድ ቀለም ለአካሉ፣ ሌላ ለፊቱ', 'Cabinet bodies in white MDF board': 'የካቢኔት አካሎች ከነጭ የMDF ቦርድ',
    'Every visible edge taped': 'እያንዳንዱ የሚታይ ጠርዝ በቴፕ የተሸፈነ', 'Backs in 18, 6 or 3 mm': 'ጀርባዎች በ18፣ 6 ወይም 3 ሚሜ', 'Doors &amp; handles': 'በሮችና እጀታዎች',
    'Handleless: finger channel or push-to-open': 'ያለ እጀታ፦ የጣት መያዣ ወይም ገፍቶ መክፈቻ', 'Aluminium-frame glass doors, clear or bronze': 'የአሉሚኒየም ፍሬም የመስታወት በሮች፣ ግልጽ ወይም ብሮንዝ',
    'Hinged, sliding and corner folding doors': 'ተከፋች፣ ተንሸራታችና የጥግ ታጣፊ በሮች', 'Soft-close hinges and drawer runners': 'በዝግታ የሚዘጉ ማጠፊያዎችና የመሳቢያ ሀዲዶች',
    'Lift-up flaps, pull-out pantries, corner units': 'ወደ ላይ የሚከፈቱ በሮች፣ የሚሳቡ የምግብ ማከማቻዎች፣ የጥግ ካቢኔቶች', 'Wall panelling and louver panels': 'የግድግዳ ፓነልና የሉቨር ፓነሎች',
    'See every colour on a room in 3D': 'ሁሉንም ቀለም በ3D ክፍል ላይ ይመልከቱ',
    # ---- home: why
    'Built from the drawing,<br><em>part by part.</em>': 'ከስዕሉ የተሰራ፣<br><em>ክፍል በክፍል።</em>', 'Exact cutting lists': 'ትክክለኛ የመቁረጫ ዝርዝሮች',
    'Cutting lists and board plans come straight from the 3D drawing: no measuring again in the workshop, less waste.': 'የመቁረጫ ዝርዝሮችና የቦርድ እቅዶች በቀጥታ ከ3D ስዕሉ ይወጣሉ፦ በወርክሾፕ ደግሞ መለካት የለም፣ ብክነት ይቀንሳል።',
    'Every part labelled': 'እያንዳንዱ ክፍል የተለጠፈ', 'Each panel carries a sticker with its code and a QR. The fitter scans it and sees where it goes.': 'እያንዳንዱ ፓነል ኮዱና QR ያለበት ተለጣፊ አለው። ገጣሚው ስካን አድርጎ የሚገባበትን ቦታ ያያል።',
    'A price for every cabinet': 'ለእያንዳንዱ ካቢኔት ዋጋ', 'The proforma shows each cabinet with its picture, sizes and price. Nothing hidden in one total.': 'ፕሮፎርማው እያንዳንዱን ካቢኔት ከምስሉ፣ ከመጠኑና ከዋጋው ጋር ያሳያል። በአንድ ጠቅላላ ዋጋ ውስጥ የተደበቀ ነገር የለም።',
    'Your room on your phone': 'ክፍልዎ በስልክዎ', 'A link with the design in 3D that you can turn, open and share with your family before you sign.': 'ከመፈረምዎ በፊት ሊያዞሩት፣ ሊከፍቱትና ለቤተሰብዎ ሊያጋሩት የሚችሉት የ3D ዲዛይን ሊንክ።',
    '<b>We work for</b> homeowners · villas &amp; residences · apartment buildings · developers · offices &amp; businesses': '<b>የምንሰራው ለ</b> የቤት ባለቤቶች · ቪላዎችና መኖሪያዎች · የአፓርትመንት ህንጻዎች · አልሚዎች · ቢሮዎችና ንግድ ድርጅቶች',
    # ---- home: book
    "Let's measure<br><em>your room.</em>": 'ክፍልዎን<br><em>እንለካ።</em>',
    'Tell us where and what. We call you to agree the day, measure every wall and bring the board samples with us.': 'የትና ምን እንደሆነ ይንገሩን። ቀኑን ለመወሰን እንደውልልዎታለን፣ እያንዳንዱን ግድግዳ እንለካለን፣ የቦርድ ናሙናዎችን ይዘን እንመጣለን።',
    'Bole, Woreda 05, Addis Ababa · open in Google Maps': 'ቦሌ፣ ወረዳ 05፣ አዲስ አበባ · በጎግል ካርታ ይክፈቱ', 'Your name': 'ስምዎ',
    'What do you need': 'ምን ይፈልጋሉ?', 'Bathroom / laundry': 'መታጠቢያ ቤት / የልብስ ማጠቢያ', 'Colours you liked (optional)': 'የወደዷቸው ቀለሞች (አማራጭ)',
    'for example KKSM-04 fronts, KKSW-01 accent': 'ለምሳሌ KKSM-04 ፊት፣ KKSW-01 ተጨማሪ ቀለም', 'Anything else (optional)': 'ሌላ ነገር (አማራጭ)',
    'Size of the room, when you want to start, questions…': 'የክፍሉ መጠን፣ መቼ መጀመር እንደሚፈልጉ፣ ጥያቄዎች…', 'Send my request': 'ጥያቄዬን ላክ',
    '© 2026 Klever Addis Trading PLC · Klever Küche · TIN 0092577661': '© 2026 ክሌቨር አዲስ ትሬዲንግ ኃ.የተ.የግ.ማ · ክሌቨር ኩሽና · ቲን 0092577661',
    # ---- plan page
    'Your walls. <em>Real Klever cabinets.</em>': 'የእርስዎ ግድግዳዎች። <em>እውነተኛ የክሌቨር ካቢኔቶች።</em>',
    'Type your walls: we fill them with cabinets from our own catalogue, the way our team would, in our real board colours. Change anything, then get an estimate.':
        'ግድግዳዎችዎን ያስገቡ፦ ቡድናችን እንደሚያደርገው ከካታሎጋችን በሆኑ ካቢኔቶች፣ በእውነተኛ የቦርድ ቀለሞቻችን እንሞላቸዋለን። ማንኛውንም ይቀይሩ፣ ከዚያም ግምታዊ ዋጋ ያግኙ።',
    'Your answers': 'የእርስዎ መልሶች', '<i>1</i>Which room?': '<i>1</i>የትኛው ክፍል?', '<i>2</i>Its shape and walls': '<i>2</i>ቅርጹና ግድግዳዎቹ',
    '<i>2</i>Its size and doors': '<i>2</i>መጠኑና በሮቹ', '<i>2</i>Its size': '<i>2</i>መጠኑ', '<i>2</i>Its width': '<i>2</i>ስፋቱ',
    '<i>2</i>Its wall and machines': '<i>2</i>ግድግዳውና ማሽኖቹ', '<i>3</i>Its colours': '<i>3</i>ቀለሞቹ', 'Corner unit': 'የጥግ ካቢኔት',
    'From 2.5 m high, top boxes close the space to the ceiling.': 'ከ2.5 ሜ ቁመት ጀምሮ የላይ ሳጥኖች እስከ ጣሪያው ያለውን ቦታ ይዘጋሉ።',
    'A fitted run of 2-door and 1-door units across the wall; top boxes from 2.5 m.': 'በግድግዳው ስፋት ባለ2 በርና ባለ1 በር ካቢኔቶች፤ ከ2.5 ሜ ጀምሮ የላይ ሳጥኖች።',
    'An open bay in the middle for the decoder, drawers or doors on either side.': 'በመሃል ለዲኮደር ክፍት ቦታ፣ በሁለቱም ጎን መሳቢያዎች ወይም በሮች።',
    'Tall open units from 1.5 m, low ones below.': 'ከ1.5 ሜ ጀምሮ ረጃጅም ክፍት ካቢኔቶች፣ ከዚያ በታች አጫጭሮች።',
    'Your room in 3D': 'ክፍልዎ በ3D', 'Your room in 3D. Drag to turn; tap a cabinet to change it or open it.': 'ክፍልዎ በ3D። ለማዞር ይጎትቱ፤ ለመቀየር ወይም ለመክፈት ካቢኔቱን ይንኩ።',
    'Your plan': 'የእርስዎ እቅድ', 'See my estimate': 'ግምታዊ ዋጋዬን አሳይ', 'Copy the link to this plan': 'የዚህን እቅድ ሊንክ ቅዳ',
    'The worktop is shown for the look; it is chosen at the visit and not in the estimate. The real price is the proforma after we measure.':
        'የስራ ጠረጴዛው (ወርክቶፕ) ለገጽታ ብቻ ነው የሚታየው፤ በጉብኝቱ ይመረጣል፣ በግምታዊ ዋጋው ውስጥ የለም። እውነተኛው ዋጋ ከለካን በኋላ ያለው ፕሮፎርማ ነው።',
    'Your estimate': 'የእርስዎ ግምታዊ ዋጋ', 'Where do we send it?': 'የት እንላክልዎ?', 'We show the estimate here at once, and call you to agree a day to measure.': 'ግምታዊ ዋጋውን እዚሁ ወዲያው እናሳያለን፣ የልኬት ቀን ለመወሰንም እንደውልልዎታለን።',
    'When you want to start, questions…': 'መቼ መጀመር እንደሚፈልጉ፣ ጥያቄዎች…', 'Show my estimate': 'ግምታዊ ዋጋዬን አሳይ',
    # ---- no price on the website (owner, 2026-12-04): "Send my plan"
    'Send my plan': 'እቅዴን ላክ', 'Who do we call?': 'ማንን እንደውል?', 'Thank you': 'እናመሰግናለን', 'Your plan is with us.': 'እቅድዎ ደርሶናል።',
    'Your plan comes with us. We call you to agree the day, measure every wall and bring the board samples.':
        'እቅድዎ ከእኛ ጋር ይመጣል። ቀኑን ለመወሰን እንደውልልዎታለን፣ እያንዳንዱን ግድግዳ እንለካለን፣ የቦርድ ናሙናዎችን ይዘን እንመጣለን።',
    'The price comes on the proforma after we measure your room, cabinet by cabinet.': 'ዋጋው ክፍልዎን ከለካን በኋላ በፕሮፎርማው ላይ ካቢኔት በካቢኔት ይመጣል።',
    'The worktop is shown for the look; it is chosen at the visit. The price comes on the proforma after we measure, cabinet by cabinet.':
        'የስራ ጠረጴዛው (ወርክቶፕ) ለገጽታ ብቻ ነው የሚታየው፤ በጉብኝቱ ይመረጣል። ዋጋው ከለካን በኋላ በፕሮፎርማው ላይ ካቢኔት በካቢኔት ይመጣል።',
    'Type your walls: we fill them with cabinets from our own catalogue, the way our team would, in our real board colours. Change anything, then send it to us: we come to measure.':
        'ግድግዳዎችዎን ያስገቡ፦ ቡድናችን እንደሚያደርገው ከካታሎጋችን በሆኑ ካቢኔቶች፣ በእውነተኛ የቦርድ ቀለሞቻችን እንሞላቸዋለን። ማንኛውንም ይቀይሩ፣ ከዚያም ይላኩልን፦ ለመለካት እንመጣለን።',
    'Type your wall sizes and see your kitchen, wardrobe, closet or TV unit in 3D, built from real Klever cabinets in real Klever board colours. Send it to us and we come to measure, in Addis Ababa.':
        'የግድግዳዎን ልኬት ያስገቡ፤ ኩሽናዎን፣ የልብስ ቁም ሳጥንዎን፣ የልብስ ክፍልዎን ወይም የቲቪ ካቢኔትዎን ከእውነተኛ የክሌቨር ካቢኔቶች እና የቦርድ ቀለሞች በ3D ይመልከቱ። ይላኩልን፤ በአዲስ አበባ ለመለካት እንመጣለን።',
    'Your walls, real Klever cabinets, real board colours, in 3D. Then a measured visit.': 'የእርስዎ ግድግዳዎች፣ እውነተኛ የክሌቨር ካቢኔቶች፣ እውነተኛ የቦርድ ቀለሞች፣ በ3D። ከዚያም የልኬት ጉብኝት።',
    'Straight, L, U and island kitchens designed in 3D around your walls, built in the Klever workshop and installed by our team in Addis Ababa. Plan yours in 3D and book a measured visit.':
        'ቀጥታ፣ ኤል፣ ዩ እና ደሴት ያላቸው ኩሽናዎች፣ በግድግዳዎ ዙሪያ በ3D ተነድፈው፣ በክሌቨር ወርክሾፕ ተሰርተው በቡድናችን በአዲስ አበባ ይገጠማሉ። የእርስዎን በ3D ይንደፉ፣ የልኬት ጉብኝት ይያዙ።',
    'After we measure, every cabinet gets its own price on the proforma, so you can add or remove one and see the difference.':
        'ከለካን በኋላ በፕሮፎርማው ላይ እያንዳንዱ ካቢኔት የራሱ ዋጋ ያገኛል፤ አንዱን ቢጨምሩ ወይም ቢቀንሱ ልዩነቱን ያያሉ።',
    # ---- work page
    'These are real designs of rooms we built, shown in the same live 3D our clients turn on their phone before they sign. Tap one: turn it, open its doors, walk inside it. The clients\' names and prices are left out.':
        'እነዚህ የሰራናቸው ክፍሎች እውነተኛ ዲዛይኖች ናቸው፤ ደንበኞቻችን ከመፈረማቸው በፊት በስልካቸው በሚያዞሩት ተመሳሳይ ቀጥታ 3D። አንዱን ይንኩ፦ ያዙሩት፣ በሮቹን ይክፈቱ፣ ውስጡ ይግቡ። የደንበኞቹ ስሞችና ዋጋዎች አልተካተቱም።',
    'Yours, <em>next?</em>': 'ቀጣዩ <em>የእርስዎ ይሁን?</em>',
    # ---- product pages
    'What we build': 'የምንሰራው', 'Planned for the way you live.': 'ለአኗኗርዎ የታቀደ።', 'Built for real homes in Addis.': 'ለእውነተኛ ቤቶች በአዲስ አበባ የተሰራ።',
    '<b>Visit & measure</b>': '<b>ጉብኝትና ልኬት</b>', '<b>3D design</b>': '<b>የ3D ዲዛይን</b>', '<b>Clear proforma</b>': '<b>ግልጽ ፕሮፎርማ</b>', '<b>Build & install</b>': '<b>መስራትና መግጠም</b>',
    'We visit, measure every wall, window and pipe, and listen to how the room needs to work.': 'እንጎበኛለን፣ እያንዳንዱን ግድግዳ፣ መስኮትና ቱቦ እንለካለን፣ ክፍሉ እንዴት መስራት እንዳለበት እናዳምጣለን።',
    'The room is drawn in 3D with its cabinets, colours and handles.': 'ክፍሉ ከካቢኔቶቹ፣ ከቀለሞቹና ከእጀታዎቹ ጋር በ3D ይሳላል።',
    'A picture and a price for every cabinet, and a phone link to approve it.': 'ለእያንዳንዱ ካቢኔት ምስልና ዋጋ፣ ለማጽደቅ የስልክ ሊንክም።',
    'Cut, edged and labelled in our workshop; installed, levelled and cleaned up by our team.': 'በወርክሾፓችን ተቆርጦ፣ ጠርዙ ተለጥፎ፣ ተለጣፊ ተደርጎ፤ በቡድናችን ተገጥሞ፣ ተስተካክሎ፣ ጸድቶ።',
    'Good to know.': 'ማወቅ ያለብዎት።', 'Can I see it before it is built?': 'ከመሰራቱ በፊት ማየት እችላለሁ?',
    'Yes. After we measure, your room is drawn in 3D. You get a link on your phone to turn it, open the doors and read the price of every cabinet before you sign.':
        'አዎ። ከለካን በኋላ ክፍልዎ በ3D ይሳላል። ከመፈረምዎ በፊት ለማዞር፣ በሮቹን ለመክፈትና የእያንዳንዱን ካቢኔት ዋጋ ለማንበብ በስልክዎ ሊንክ ያገኛሉ።',
    'How is the price made?': 'ዋጋው እንዴት ይሰራል?',
    'Every cabinet has its own price on the proforma, so you can add or remove one and see the difference. Plan your room on this website for an estimate; the real price is the proforma after we measure.':
        'በፕሮፎርማው ላይ እያንዳንዱ ካቢኔት የራሱ ዋጋ አለው፤ አንዱን ቢጨምሩ ወይም ቢቀንሱ ልዩነቱን ያያሉ። ለግምታዊ ዋጋ ክፍልዎን በዚህ ድረ-ገጽ ይንደፉ፤ እውነተኛው ዋጋ ከለካን በኋላ ያለው ፕሮፎርማ ነው።',
    'How do I pay?': 'እንዴት እከፍላለሁ?', 'Half when you sign, the other half before production starts.': 'ግማሹን ሲፈርሙ፣ ቀሪውን ግማሽ ምርት ከመጀመሩ በፊት።',
    'Where do you work?': 'የት ትሰራላችሁ?', 'We measure, deliver and install in Addis Ababa.': 'በአዲስ አበባ እንለካለን፣ እናደርሳለን፣ እንገጥማለን።',
    'See yours <em>before it is built.</em>': 'የእርስዎን <em>ከመሰራቱ በፊት ይመልከቱ።</em>',
    'Kitchens made to measure, <em>in Addis Ababa.</em>': 'በልክ የሚሰሩ ኩሽናዎች፣ <em>በአዲስ አበባ።</em>',
    'Straight, L-shaped, U-shaped and island kitchens, designed in 3D around your walls, built in our own workshop and installed by our own team.':
        'ቀጥታ፣ ኤል ቅርጽ፣ ዩ ቅርጽ እና ደሴት ያላቸው ኩሽናዎች፣ በግድግዳዎ ዙሪያ በ3D ተነድፈው፣ በራሳችን ወርክሾፕ ተሰርተው፣ በራሳችን ቡድን ይገጠማሉ።',
    'Plan your kitchen in 3D': 'ኩሽናዎን በ3D ይንደፉ', 'Pantry towers and oven + microwave towers up to the ceiling.': 'እስከ ጣሪያ የምግብ ማከማቻና የኦቨን + ማይክሮዌቭ ረጃጅም ካቢኔቶች።',
    'Corners that work': 'የሚሰሩ ጥጎች', 'Blind corners and L corner units, nothing lost in the corner.': 'የተዘጉ ጥጎችና የኤል ጥግ ካቢኔቶች፤ በጥጉ ምንም አይባክንም።',
    'Drawers everywhere': 'በሁሉም ቦታ መሳቢያዎች', 'One, two or three drawers in a unit, cutlery trays, soft-close runners.': 'በአንድ ካቢኔት አንድ፣ ሁለት ወይም ሶስት መሳቢያዎች፣ የማንኪያ ትሪዎች፣ በዝግታ የሚዘጉ ሀዲዶች።',
    'Handles or none': 'በእጀታ ወይም ያለ እጀታ', 'A handleless finger channel or push-to-open, or the handles you choose.': 'እጀታ የሌለው የጣት መያዣ ወይም ገፍቶ መክፈቻ፣ ወይም የሚመርጡት እጀታ።',
    'Glass and light': 'መስታወትና መብራት', 'Aluminium-frame glass wall units and LED light under the wall units.': 'የአሉሚኒየም ፍሬም የመስታወት ግድግዳ ካቢኔቶችና ከግድግዳ ካቢኔቶቹ ስር የLED መብራት።',
    'Your colours': 'የእርስዎ ቀለሞች', 'More than 60 board colours: Super Matt, high gloss, wood and stone looks.': 'ከ60 በላይ የቦርድ ቀለሞች፦ ሱፐር ማት፣ አንጸባራቂ፣ የእንጨትና የድንጋይ መልክ።',
    'Wardrobes that fit the wall, <em>to the ceiling.</em>': 'ግድግዳውን የሚሞሉ የልብስ ቁም ሳጥኖች፣ <em>እስከ ጣሪያ።</em>',
    'Wall-to-wall wardrobes planned inside before they are built: hanging space, shelves, drawers and racks where you need them.':
        'ከመሰራታቸው በፊት ውስጣቸው የታቀደ ከግድግዳ እስከ ግድግዳ የልብስ ቁም ሳጥኖች፦ መስቀያ፣ መደርደሪያ፣ መሳቢያና መስቀያዎች በሚፈልጉበት ቦታ።',
    'Plan your wardrobe in 3D': 'የልብስ ቁም ሳጥንዎን በ3D ይንደፉ', 'Doors your way': 'በሮች እንደፈለጉ', 'Board doors, sliding doors or aluminium-frame glass doors.': 'የቦርድ በሮች፣ ተንሸራታች በሮች ወይም የአሉሚኒየም ፍሬም የመስታወት በሮች።',
    'Drawers inside or under': 'መሳቢያዎች በውስጥ ወይም ከስር', 'Inner drawers behind the doors, or drawers under them.': 'ከበሮቹ ጀርባ የውስጥ መሳቢያዎች፣ ወይም ከበሮቹ ስር መሳቢያዎች።',
    'Up to the ceiling': 'እስከ ጣሪያ', 'Top boxes close the space above, nothing left for dust.': 'የላይ ሳጥኖች ከላይ ያለውን ቦታ ይዘጋሉ፤ ለአቧራ ምንም ቦታ አይቀርም።',
    'Planned inside': 'ውስጡ የታቀደ', 'Hanging rails, shelves, shoe pull-outs, tie and trouser racks.': 'የልብስ መስቀያ ዘንጎች፣ መደርደሪያዎች፣ የሚሳቡ የጫማ መደርደሪያዎች፣ የክራቫትና የሱሪ መስቀያዎች።',
    'Hidden places': 'የተደበቁ ቦታዎች', 'A safe or a secret drawer, built into the wardrobe.': 'በልብስ ቁም ሳጥኑ ውስጥ የተሰራ ካዝና ወይም ሚስጥራዊ መሳቢያ።',
    'Light inside': 'የውስጥ መብራት', 'LED light in glass wardrobes and on the shelves.': 'በመስታወት የልብስ ቁም ሳጥኖችና በመደርደሪያዎች ላይ የLED መብራት።',
    'A walk-in closet, <em>planned like a boutique.</em>': 'የልብስ ክፍል፣ <em>እንደ ቡቲክ የታቀደ።</em>',
    'Open hanging zones, shelves, shoe and bag display, glass doors and a drawer island, planned as one system around the room.':
        'ክፍት መስቀያዎች፣ መደርደሪያዎች፣ የጫማና የቦርሳ ማሳያ፣ የመስታወት በሮችና የመሳቢያ ደሴት፣ በክፍሉ ዙሪያ እንደ አንድ ስርዓት የታቀዱ።',
    'Plan your closet in 3D': 'የልብስ ክፍልዎን በ3D ይንደፉ', 'Open hanging': 'ክፍት መስቀያ', 'Long and short hanging zones at the heights you use.': 'በሚጠቀሙበት ቁመት ረጅምና አጭር መስቀያዎች።',
    'Shelves and shoes': 'መደርደሪያዎችና ጫማዎች', 'Shelves for folded clothes, shoe and bag display.': 'ለታጠፉ ልብሶች መደርደሪያዎች፣ የጫማና የቦርሳ ማሳያ።',
    'A drawer island': 'የመሳቢያ ደሴት', 'Drawers in the middle of the room, with a glass top if you like.': 'በክፍሉ መሃል መሳቢያዎች፣ ከፈለጉ በመስታወት አናት።',
    'Aluminium-frame glass doors for what you want to see.': 'ማየት ለሚፈልጉት የአሉሚኒየም ፍሬም የመስታወት በሮች።', 'LED light in the shelves and the glass units.': 'በመደርደሪያዎችና በመስታወት ካቢኔቶች ውስጥ የLED መብራት።',
    'The body and the fronts in any of our board colours.': 'አካሉና ፊቱ በማንኛውም የቦርድ ቀለማችን።',
    'TV walls that hide <em>the clutter.</em>': 'ዝርክርክነትን <em>የሚደብቁ የቲቪ ግድግዳዎች።</em>', 'Plan your TV unit in 3D': 'የቲቪ ካቢኔትዎን በ3D ይንደፉ',
    'Wall-hung units': 'ግድግዳ ላይ የሚሰቀሉ ካቢኔቶች', 'Drawers or doors, with an open bay for the decoder.': 'መሳቢያዎች ወይም በሮች፣ ለዲኮደር ክፍት ቦታ ያላቸው።',
    'Louver panels': 'የሉቨር ፓነሎች', 'Board strips on a backing, behind the TV or on the whole wall.': 'በጀርባ ቦርድ ላይ የተለጠፉ የቦርድ ስትሪፖች፣ ከቲቪው ጀርባ ወይም በሙሉ ግድግዳው።',
    'LED light under the units and along the panel.': 'ከካቢኔቶቹ ስርና በፓነሉ ርዝመት የLED መብራት።', 'Hidden cables': 'የተደበቁ ኬብሎች',
    'Cable paths planned in the drawing, not drilled on the day.': 'የኬብል መንገዶች በስዕሉ ይታቀዳሉ፣ በዕለቱ አይቦረቦሩም።', 'Open shelves and tall units beside the TV.': 'ከቲቪው አጠገብ ክፍት መደርደሪያዎችና ረጃጅም ካቢኔቶች።',
    'Wood, matt or gloss, in any of our board colours.': 'እንጨት፣ ማት ወይም አንጸባራቂ፣ በማንኛውም የቦርድ ቀለማችን።',
    'Board colours': 'የቦርድ ቀለሞች', 'Every colour we build with, <em>by its code.</em>': 'የምንሰራባቸው ሁሉም ቀለሞች፣ <em>በኮዳቸው።</em>',
    'Fronts and bodies in Super Matt, high gloss UV, wood, stone and linen looks. Tell us the code and we know the board. A screen never shows a colour exactly: we bring the real samples to your visit.':
        'የፊት ገጾችና አካሎች በሱፐር ማት፣ አንጸባራቂ UV፣ የእንጨት፣ የድንጋይና የሊነን መልክ። ኮዱን ይንገሩን፤ ቦርዱን እናውቃለን። ስክሪን ቀለምን በትክክል አያሳይም፦ በጉብኝቱ ቀን እውነተኛ ናሙናዎችን እናመጣለን።',
    'Try them on your room in 3D': 'በክፍልዎ ላይ በ3D ይሞክሯቸው',
    # ---- the questions page (2026-12-06), also the FAQ data Google and AI chats read
    'All questions': 'ሁሉም ጥያቄዎች',
    'Kitchens and wardrobes in Addis Ababa: questions answered | Klever Küche': 'ኩሽናዎችና የልብስ ቁም ሳጥኖች በአዲስ አበባ፦ ለጥያቄዎችዎ መልስ | ክሌቨር ኩሽና',
    'Straight answers about made-to-measure kitchens, wardrobes, walk-in closets and TV units in Addis Ababa: who builds them, and how the design, price, payment and installation work at Klever Küche.':
        'በአዲስ አበባ በልክ ስለሚሰሩ ኩሽናዎች፣ የልብስ ቁም ሳጥኖች፣ የልብስ ክፍሎችና የቲቪ ካቢኔቶች ግልጽ መልሶች፦ ማን እንደሚሰራቸው፣ እና በክሌቨር ኩሽና ዲዛይኑ፣ ዋጋው፣ ክፍያውና መግጠሙ እንዴት እንደሚሰሩ።',
    'Kitchens and wardrobes in Addis Ababa, <em>your questions answered.</em>': 'ኩሽናዎችና የልብስ ቁም ሳጥኖች በአዲስ አበባ፣ <em>ለጥያቄዎችዎ መልስ።</em>',
    'What people ask before they order a kitchen, a wardrobe or a closet from Klever Küche. Your question is not here? Call 0963 999 992 or write to us on Telegram.':
        'ሰዎች ኩሽና፣ የልብስ ቁም ሳጥን ወይም የልብስ ክፍል ከክሌቨር ኩሽና ከማዘዛቸው በፊት የሚጠይቁት። ጥያቄዎ እዚህ የለም? ወደ 0963 999 992 ይደውሉ ወይም በቴሌግራም ይጻፉልን።',
    'About Klever': 'ስለ ክሌቨር', 'Who we are, <em>what we make.</em>': 'ማን እንደሆንን፣ <em>ምን እንደምንሰራ።</em>',
    'Design and price': 'ዲዛይንና ዋጋ', 'See it first, <em>then decide.</em>': 'መጀመሪያ ይዩት፣ <em>ከዚያ ይወስኑ።</em>',
    'Order and installation': 'ትዕዛዝና መግጠም', 'From signing <em>to the finished room.</em>': 'ከፊርማ <em>እስከ ተጠናቀቀው ክፍል።</em>',
    'Who makes kitchen cabinets to measure in Addis Ababa?': 'በአዲስ አበባ የኩሽና ካቢኔቶችን በልክ የሚሰራው ማን ነው?',
    'Klever Küche, the kitchen and furniture brand of Klever Addis Trading PLC, a licensed furniture maker in Bole, Addis Ababa. We design kitchens, wardrobes, walk-in closets and TV units in 3D, build them in our own workshop and install them with our own team.':
        'ክሌቨር ኩሽና፣ በቦሌ፣ አዲስ አበባ ፈቃድ ያለው የቤት ዕቃ አምራች የሆነው የክሌቨር አዲስ ትሬዲንግ ኃ.የተ.የግ.ማ የኩሽናና የቤት ዕቃ ብራንድ። ኩሽናዎችን፣ የልብስ ቁም ሳጥኖችን፣ የልብስ ክፍሎችንና የቲቪ ካቢኔቶችን በ3D እንነድፋለን፣ በራሳችን ወርክሾፕ እንሰራቸዋለን፣ በራሳችን ቡድን እንገጥማቸዋለን።',
    'What does Klever make?': 'ክሌቨር ምን ይሰራል?',
    'Straight, L-shaped, U-shaped and island kitchens; wardrobes with board, sliding or aluminium-glass doors; walk-in closets; TV units and media walls; laundry units and open shelving. Every piece is made to the measure of your walls.':
        'ቀጥታ፣ ኤል ቅርጽ፣ ዩ ቅርጽ እና ደሴት ያላቸው ኩሽናዎች፤ የቦርድ፣ ተንሸራታች ወይም የአሉሚኒየም መስታወት በር ያላቸው የልብስ ቁም ሳጥኖች፤ የልብስ ክፍሎች፤ የቲቪ ካቢኔቶችና የቲቪ ግድግዳዎች፤ የልብስ ማጠቢያ ክፍል ካቢኔቶችና ክፍት መደርደሪያዎች። እያንዳንዱ ዕቃ በግድግዳዎ ልክ ይሰራል።',
    'Where is Klever, and where do you install?': 'ክሌቨር የት ነው? የት ትገጥማላችሁ?',
    'Our office is in Bole, Woreda 05, Addis Ababa. We measure, deliver and install in Addis Ababa.': 'ቢሯችን ቦሌ፣ ወረዳ 05፣ አዲስ አበባ ነው። በአዲስ አበባ እንለካለን፣ እናደርሳለን፣ እንገጥማለን።',
    'Can I see rooms Klever has built?': 'ክሌቨር የሰራቸውን ክፍሎች ማየት እችላለሁ?',
    "Yes. Real Klever orders are on this website in live 3D, cabinet by cabinet, the way our clients see them before they sign. The clients' names and prices are left out.":
        'አዎ። እውነተኛ የክሌቨር ትዕዛዞች በዚህ ድረ-ገጽ በቀጥታ 3D፣ ካቢኔት በካቢኔት፣ ደንበኞቻችን ከመፈረማቸው በፊት እንደሚያዩት አሉ። የደንበኞቹ ስሞችና ዋጋዎች አልተካተቱም።',
    'Can I plan my room myself online?': 'ክፍሌን ራሴ በኦንላይን መንደፍ እችላለሁ?',
    'Yes. On the planner you choose the room, type the length of your walls and pick the colours, and real Klever cabinets stand in 3D. Send us the plan and we call you to book a measured visit.':
        'አዎ። በመንደፊያው ላይ ክፍሉን ይመርጣሉ፣ የግድግዳዎችዎን ርዝመት ይጽፋሉ፣ ቀለሞቹን ይመርጣሉ፤ እውነተኛ የክሌቨር ካቢኔቶች በ3D ይቆማሉ። እቅዱን ይላኩልን፤ የልኬት ጉብኝት ለመያዝ እንደውልልዎታለን።',
    'Which colours can I choose?': 'የትኞቹን ቀለሞች መምረጥ እችላለሁ?',
    'More than 60 board colours: Super Matt, high gloss UV, wood, stone and linen looks, each with its Klever code. A screen never shows a colour exactly, so we bring the real samples to your visit.':
        'ከ60 በላይ የቦርድ ቀለሞች፦ ሱፐር ማት፣ አንጸባራቂ UV፣ የእንጨት፣ የድንጋይና የሊነን መልክ፣ እያንዳንዳቸው በክሌቨር ኮዳቸው። ስክሪን ቀለምን በትክክል አያሳይም፤ ስለዚህ እውነተኛዎቹን ናሙናዎች ወደ ጉብኝትዎ ይዘን እንመጣለን።',
    'What about corners, drawers and handles?': 'ስለ ጥጎች፣ መሳቢያዎችና እጀታዎችስ?',
    'Blind corners and L corner units, so nothing is lost in the corner; one, two or three drawers in a unit with soft-close runners; a handleless finger channel, push-to-open, or the handles you choose.':
        'የተዘጉ ጥጎችና የኤል ጥግ ካቢኔቶች፣ በጥጉ ምንም እንዳይባክን፤ በአንድ ካቢኔት አንድ፣ ሁለት ወይም ሶስት መሳቢያዎች በዝግታ በሚዘጉ ሀዲዶች፤ እጀታ የሌለው የጣት መያዣ፣ ገፍቶ መክፈቻ፣ ወይም የሚመርጡት እጀታ።',
    'Half when you sign, the other half before production starts. Production starts once both are paid.':
        'ግማሹን ሲፈርሙ፣ ቀሪውን ግማሽ ምርት ከመጀመሩ በፊት። ምርቱ የሚጀምረው ሁለቱም ከተከፈሉ በኋላ ነው።',
    'What happens after I sign?': 'ከፈረምኩ በኋላ ምን ይሆናል?',
    'You sign the drawings before production; a change after signing is priced again. Every part is then cut, edged and labelled in our workshop, and our team installs, levels and adjusts every door and drawer, cleans up and hands the room over.':
        'ከምርት በፊት ስዕሎቹን ይፈርማሉ፤ ከፈረሙ በኋላ የሚደረግ ለውጥ እንደገና ዋጋ ይወጣለታል። ከዚያ እያንዳንዱ ቁራጭ በወርክሾፓችን ተቆርጦ፣ ጠርዙ ተለጥፎ፣ ተለጣፊ ይደረግበታል፤ ቡድናችን ይገጥማል፣ እያንዳንዱን በርና መሳቢያ ያስተካክላል፣ ያጸዳል፣ ክፍሉንም ያስረክባል።',
    'What must be ready before installation?': 'ከመግጠም በፊት ምን መዘጋጀት አለበት?',
    'Finished walls, a level floor, and the electricity and water points in place.': 'የተጠናቀቁ ግድግዳዎች፣ ቀጥ ያለ ወለል፣ እና የኤሌክትሪክና የውሃ መስመሮች በቦታቸው።',
    'Are the worktop, sink and appliances included?': 'ወርክቶፑ፣ ሲንኩና የኤሌክትሪክ ዕቃዎቹ ተካትተዋል?',
    'Stone worktops, appliances, sinks, taps and LED strips are included when they are listed on your proforma.':
        'የድንጋይ ወርክቶፖች፣ የኤሌክትሪክ ዕቃዎች፣ ሲንኮች፣ ቧንቧዎችና የLED መብራቶች የሚካተቱት በፕሮፎርማዎ ላይ ከተዘረዘሩ ነው።',
    'How do I start?': 'እንዴት እጀምራለሁ?',
    'Call 0963 999 992, write to us on Telegram, or book a measured visit on this website. We come, measure every wall, window and pipe, and draw your room in 3D.':
        'ወደ 0963 999 992 ይደውሉ፣ በቴሌግራም ይጻፉልን፣ ወይም በዚህ ድረ-ገጽ የልኬት ጉብኝት ይያዙ። መጥተን እያንዳንዱን ግድግዳ፣ መስኮትና ቱቦ እንለካለን፣ ክፍልዎንም በ3D እንስላለን።',
}

# the scripts' words (js/plan.js, js/site.js, js/rooms3d.js) -> js/am.js
JS = {
    'Super Matt': 'ሱፐር ማት', 'High gloss': 'አንጸባራቂ', 'Wood': 'እንጨት', 'Stone': 'ድንጋይ', 'Linen': 'ሊነን', 'MDF': 'MDF', 'Wood-look': 'የእንጨት መልክ', 'Linen-look': 'የሊነን መልክ', 'High gloss UV': 'አንጸባራቂ UV', 'Stone-look': 'የድንጋይ መልክ',
    'Kitchen': 'ኩሽና', 'Wardrobe': 'የልብስ ቁም ሳጥን', 'Walk-in closet': 'የልብስ ክፍል', 'TV unit': 'የቲቪ ካቢኔት', 'Laundry': 'የልብስ ማጠቢያ ክፍል', 'Open shelves': 'ክፍት መደርደሪያዎች',
    'Wall {1} {2} m': 'ግድግዳ {1} {2} ሜ', '{1} corner(s) ({2})': '{1} ጥግ ({2})', 'blind': 'የተዘጋ', 'L unit': 'የኤል ካቢኔት', 'oven in a base': 'ኦቨን በታች ካቢኔት',
    '{1} × {2}-drawer': '{1} × ባለ{2} መሳቢያ', '{1} alu glass': '{1} የአሉሚኒየም መስታወት', '{1} tall': '{1} ረጃጅም', 'wall units above': 'ከላይ የግድግዳ ካቢኔቶች',
    'no wall units': 'የግድግዳ ካቢኔት የለም', '{1}-door wardrobe, {2} m wide, {3} m high': 'ባለ{1} በር የልብስ ቁም ሳጥን፣ ስፋት {2} ሜ፣ ቁመት {3} ሜ',
    'cabinets cover {1} m': 'ካቢኔቶቹ {1} ሜ ይሸፍናሉ', 'cabinets cover {1} m, {2} m left free': 'ካቢኔቶቹ {1} ሜ ይሸፍናሉ፣ {2} ሜ ክፍት ይቀራል', 'aluminium glass doors': 'የአሉሚኒየም መስታወት በሮች',
    '{1} drawers under the doors in each module': 'በእያንዳንዱ ክፍል ከበሮቹ ስር {1} መሳቢያዎች', '{1} inner drawers behind the doors in each module': 'በእያንዳንዱ ክፍል ከበሮቹ ጀርባ {1} የውስጥ መሳቢያዎች',
    '{1} × {2} m closet': '{1} × {2} ሜ የልብስ ክፍል', '{1} m wall': '{1} ሜ ግድግዳ', 'washer + dryer stacked': 'ማጠቢያ + ማድረቂያ ተደራርበው', 'washer + dryer': 'ማጠቢያ + ማድረቂያ',
    '1 washer': '1 ማጠቢያ ማሽን', '{1} x {2} m open shelves': '{1} x {2} ሜ ክፍት መደርደሪያዎች', '{1} m TV unit, {2}': '{1} ሜ የቲቪ ካቢኔት፣ {2}', 'doors': 'በሮች', 'drawers': 'መሳቢያዎች',
    '{n} doors': '{n} በሮች', '{n} door': '{n} በር', '{n} drawers': '{n} መሳቢያዎች', '{n} drawer': '{n} መሳቢያ', '{n} inner': '{n} የውስጥ', 'aluminium glass': 'የአሉሚኒየም መስታወት',
    'No cabinet fits yet: make the wall longer.': 'እስካሁን ምንም ካቢኔት አይገባም፦ ግድግዳውን ያርዝሙ።', '{n} cabinet': '{n} ካቢኔት', '{n} cabinets': '{n} ካቢኔቶች', 'Wall {w}': 'ግድግዳ {w}', '{n} cm': '{n} ሴ.ሜ',
    'Left over at the end of the run (closed with a filler at the visit): {x}.': 'በረድፉ መጨረሻ የሚቀር (በጉብኝቱ በሙሌት ይዘጋል)፦ {x}።',
    'Glass doors come on 600 and 900 wide wall units: your walls took {n}. Tap a wall unit in 3D to choose glass where it fits.': 'የመስታወት በሮች በ600 እና 900 ስፋት የግድግዳ ካቢኔቶች ላይ ይመጣሉ፦ ግድግዳዎችዎ {n} ወሰዱ። በሚገባበት ቦታ መስታወት ለመምረጥ በ3D የግድግዳ ካቢኔት ይንኩ።',
    '{w} mm wide': 'ስፋት {w} ሚሜ', 'change it for:': 'በዚህ ይቀይሩት፦', 'no other cabinet of this width; tap its doors in 3D to open them': 'በዚህ ስፋት ሌላ ካቢኔት የለም፤ በሮቹን ለመክፈት በ3D ይንኩ',
    'glass': 'መስታወት', '{n} shelves': '{n} መደርደሪያዎች', 'Link copied': 'ሊንኩ ተቀድቷል', 'Copy this link:': 'ይህን ሊንክ ይቅዱ፦', 'Copy the link to this plan': 'የዚህን እቅድ ሊንክ ቅዳ',
    'Please write your name.': 'እባክዎ ስምዎን ይጻፉ።', 'Please write a phone number we can call (for example 0911 234 567).': 'እባክዎ የምንደውልበት ስልክ ቁጥር ይጻፉ (ለምሳሌ 0911 234 567)።',
    'Please choose the sub-city.': 'እባክዎ ክፍለ ከተማውን ይምረጡ።', 'Working out your estimate…': 'ግምታዊ ዋጋዎ እየተሰራ ነው…', 'Including {v}% VAT.': '{v}% ተ.እ.ታ ጨምሮ።',
    'For the cabinets in {f} fronts and {b} body, at our standard sizes. The real price is the proforma after we measure your room.': 'ለካቢኔቶቹ በ{f} ፊትና በ{b} አካል፣ በመደበኛ መጠኖቻችን። እውነተኛው ዋጋ ክፍልዎን ከለካን በኋላ ያለው ፕሮፎርማ ነው።',
    'Request {n}': 'ጥያቄ ቁጥር {n}', 'We have your request.': 'ጥያቄዎ ደርሶናል።', 'We will call you on {p} to agree the day of your visit.': 'የጉብኝቱን ቀን ለመወሰን በ{p} እንደውልልዎታለን።',
    'Too many estimates from this phone today. Please call 0963 999 992.': 'ዛሬ ከዚህ ስልክ ብዙ ግምታዊ ዋጋዎች ተጠይቀዋል። እባክዎ ወደ 0963 999 992 ይደውሉ።',
    'It did not go through. Please try again, or call 0963 999 992 / write to @Klever_Kuche on Telegram.': 'አልተላከም። እባክዎ እንደገና ይሞክሩ፣ ወይም ወደ 0963 999 992 ይደውሉ / በቴሌግራም @Klever_Kuche ይጻፉ።',
    'Br {n}': '{n} ብር',
    'Tall larder and oven tower, drawers, a sink unit and wall units with aluminium-glass doors and LED light.': 'ረጅም የምግብ ማከማቻና የኦቨን ካቢኔት፣ መሳቢያዎች፣ የሲንክ ካቢኔት እና የአሉሚኒየም መስታወት በሮችና የLED መብራት ያላቸው የግድግዳ ካቢኔቶች።',
    'Base units': 'የታች ካቢኔቶች', 'Wall & tall units': 'የግድግዳና ረጃጅም ካቢኔቶች', 'kitchen': 'ኩሽና',
    'Inner drawers, a lit aluminium-glass centre, outer drawers and top boxes up to the ceiling.': 'የውስጥ መሳቢያዎች፣ መሃሉ የበራ የአሉሚኒየም መስታወት፣ የውጭ መሳቢያዎችና እስከ ጣሪያ የላይ ሳጥኖች።',
    'Doors & drawers': 'በሮችና መሳቢያዎች', 'Top boxes': 'የላይ ሳጥኖች', 'wardrobe': 'የልብስ ቁም ሳጥን',
    'Open hanging and shelves on three walls, a glass unit in the middle and a drawer island.': 'በሶስት ግድግዳዎች ክፍት መስቀያና መደርደሪያዎች፣ በመሃል የመስታወት ካቢኔትና የመሳቢያ ደሴት።',
    'Shelving units': 'የመደርደሪያ ካቢኔቶች', 'Drawer island': 'የመሳቢያ ደሴት', 'walk-in closet': 'የልብስ ክፍል',
    'TV wall': 'የቲቪ ግድግዳ', 'Wall-hung TV units with LED light below, on a louver panel of board strips.': 'ከስር የLED መብራት ያላቸው ግድግዳ ላይ የሚሰቀሉ የቲቪ ካቢኔቶች፣ ከቦርድ ስትሪፕ በተሰራ የሉቨር ፓነል ላይ።',
    'TV units': 'የቲቪ ካቢኔቶች', 'Louver panel': 'የሉቨር ፓነል',
    'Sending…': 'እየተላከ ነው…', 'Thank you, {n}.': 'እናመሰግናለን፣ {n}።', 'Your request number is {n}.': 'የጥያቄዎ ቁጥር {n} ነው።',
    'We will call you on {p} to agree the day.': 'ቀኑን ለመወሰን በ{p} እንደውልልዎታለን።', 'We already have your requests for today. Please call 0963 999 992.': 'የዛሬ ጥያቄዎችዎ ደርሰውናል። እባክዎ ወደ 0963 999 992 ይደውሉ።',
    'Please check your name, phone and sub-city.': 'እባክዎ ስምዎን፣ ስልክዎንና ክፍለ ከተማዎን ያረጋግጡ።',
    'It did not send: the connection failed. Please call 0963 999 992 or write to us on Telegram @Klever_Kuche.': 'አልተላከም፦ ግንኙነቱ ተቋርጧል። እባክዎ ወደ 0963 999 992 ይደውሉ ወይም በቴሌግራም @Klever_Kuche ይጻፉልን።',
    'Lighting your room…': 'ክፍልዎን በማብራት ላይ…',
    'Walk inside': 'ወደ ውስጥ ግባ', 'From outside': 'ከውጭ ተመልከት', 'Open all': 'ሁሉንም ክፈት', 'Close all': 'ሁሉንም ዝጋ', 'Daylight': 'ቀን', 'Evening': 'ምሽት',
    'A': 'ሀ', 'B': 'ለ', 'C': 'ሐ',
}
