// Mare Liberum · the buying needs the sea keeps a page for (since 3.229 a leaf of its own, moved unchanged out of node/needs.mjs),
// so that the deal check can read the words for kinds of products without the pages. This leaf imports nothing.
const GROUPS = {
  'Shoes & clothing': `running shoes;women's running shoes;men's running shoes;trail running shoes;sneakers;white sneakers;hiking boots;waterproof hiking boots;chelsea boots;sandals;slippers;dress shoes;loafers;
winter jacket;down jacket;rain jacket;fleece jacket;denim jacket;hoodie;sweatshirt;t-shirt;organic cotton t-shirt;linen shirt;flannel shirt;jeans;chinos;cargo pants;dress;summer dress;
swimwear;bikini;lingerie;underwear;merino wool socks;socks;yoga pants;leggings;sports bra;running shorts;cycling jersey;compression socks;sportswear;suit;tie;
cashmere sweater;wool sweater;cardigan;beanie;hat;baseball cap;scarf;gloves;streetwear;vintage clothing;workwear;scrubs;pajamas`,
  'Bags & accessories': `sunglasses;watch;minimalist watch;leather watch strap;necklace;gold necklace;earrings;silver earrings;pearl earrings;ring;engagement ring;wedding band;bracelet;
handbag;tote bag;crossbody bag;backpack;laptop backpack;wallet;leather wallet;minimalist wallet;luggage;carry-on suitcase;belt;leather belt;keychain`,
  'Electronics': `headphones;noise cancelling headphones;earbuds;wireless earbuds;bluetooth speaker;phone case;iphone case;charger;wireless charger;magsafe charger;power bank;usb c cable;usb c hub;
laptop sleeve;laptop stand;mechanical keyboard;mouse;monitor;webcam;microphone;ring light;phone tripod;camera;camera lens;camera bag;drone;smart watch;apple watch band;fitness tracker;
gaming controller;gaming headset;video game;e-reader;tablet case;smart plug;led strip lights;security camera;robot vacuum;air purifier;humidifier`,
  'Home & living': `sofa;office chair;ergonomic chair;desk;standing desk;bed frame;mattress;pillow;silk pillowcase;bedding;linen bedding;duvet;weighted blanket;throw blanket;throw pillow;towel;bath towel set;
bath mat;shower curtain;rug;rug runner;curtains;lamp;floor lamp;ceiling light;candle;scented candle;beeswax candle;soy candle;vase;wall art;poster;mirror;storage box;shelf;
plant pot;artificial plant;doormat;clock;picture frame;desk organizer`,
  'Kitchen': `coffee maker;espresso machine;coffee grinder;pour over coffee;cold brew coffee maker;french press;kettle;tea kettle;blender;air fryer;rice cooker;knife set;japanese knife;
cutting board;cookware;frying pan;cast iron skillet;dutch oven;baking sheet;mixing bowl;water bottle;insulated water bottle;lunch box;tumbler;travel mug;mug;wine glasses;whisky glass;
reusable straws;beeswax wraps;food storage containers`,
  'Food & drink': `coffee beans;organic coffee beans;decaf coffee;espresso beans;tea;loose leaf tea;herbal tea;green tea;matcha;ceremonial matcha;chai;chocolate;dark chocolate;snacks;
healthy snacks;jerky;granola;hot sauce;olive oil;spices;honey;maple syrup;protein powder;vegan protein powder;protein bars;supplements;vitamins;magnesium;collagen;electrolytes;
energy drink;kombucha;wine;natural wine;craft beer;non alcoholic beer;gift basket`,
  'Beauty & care': `skincare;moisturizer;face serum;vitamin c serum;retinol serum;sunscreen;mineral sunscreen;cleanser;face mask;lip balm;body lotion;shampoo;shampoo bar;conditioner;hair oil;
hair mask;dry shampoo;perfume;cologne;makeup;lipstick;mascara;foundation;nail polish;press on nails;beard oil;beard trimmer;razor;safety razor;electric toothbrush;toothbrush;
toothpaste tablets;natural deodorant;soap;bath bombs;body scrub;essential oils;diffuser;massage gun`,
  'Pets': `dog food;grain free dog food;dog treats;dog toy;dog collar;dog leash;dog harness;dog bed;orthopedic dog bed;cat food;cat toy;cat litter;cat tree;cat bed;pet carrier;aquarium;bird feeder`,
  'Baby & kids': `baby clothes;organic baby clothes;stroller;diapers;baby carrier;baby toy;baby blanket;kids shoes;kids backpack;wooden toys;lego;plush toy;toy car;doll;puzzle;board game;
kids books;art supplies for kids`,
  'Sports & outdoor': `bike;e-bike;bike helmet;bike light;bike saddle;skateboard;surfboard;wetsuit;snowboard;ski;ski goggles;tent;sleeping bag;camping stove;camping chair;hammock;headlamp;
fishing rod;golf balls;golf club;tennis racket;pickleball paddle;yoga mat;dumbbells;kettlebell;resistance bands;climbing shoes;running vest;hydration pack;marathon gel;
gym bag;jump rope;foam roller`,
  'Music, books & hobbies': `guitar;guitar strings;guitar pedal;ukulele;drum sticks;piano keyboard;vinyl record;turntable;studio headphones;books;cookbook;comic;notebook;planner;fountain pen;pencil;
markers;art supplies;paint brushes;canvas;watercolor paint;sewing;yarn;knitting needles;embroidery kit;stickers;greeting cards;puzzle 1000 pieces;tarot cards;crystals;incense`,
  'Garden & tools': `tools;drill;screwdriver;tool set;garden hose;seeds;vegetable seeds;fertilizer;raised garden bed;lawn mower;grill;bbq sauce;outdoor lights;car accessories;car phone mount;
motorcycle helmet;flashlight;multitool`,
  'Gifts': `gift card;gift box;gifts for him;gifts for her;gifts for dad;gifts for mom;personalized gift;custom jewelry;birthday gift;anniversary gift;housewarming gift;christmas gift`,
};
const split = (s) => s.split(/[;\n]/).map((x) => x.trim()).filter(Boolean);
export const NEED_GROUPS = Object.fromEntries(Object.entries(GROUPS).map(([g, s]) => [g, [...new Set(split(s))]]));
export const NEEDS = [...new Set(Object.values(NEED_GROUPS).flat())];
