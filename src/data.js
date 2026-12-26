// All site content that is likely to change lives here: prices, spots, seasons, FAQs, credits.

export const BRAND = {
  name: 'Dhaar',
  town: { name: 'Chakrata', lat: 30.7016, lon: 77.8696, alt: 2118 },
};

// Prices are per person, per night, in rupees.
export const PRICING = {
  tent: 349,
  meals: 150,
  hotelRoom: 3500, // typical in-season room rate used for the comparison
  hotelRoomSleeps: 2,
};

// Each spot shows a short looping film of three shots (public/media/spot-*.mp4). The shots are stock
// footage standing in for the real places until the team films its own camps; see CREDITS.md.
export const SPOTS = [
  {
    id: 'chilmiri',
    name: 'Chilmiri Neck',
    tag: 'The sunset ridge',
    body: 'A grassy viewpoint just above Chakrata town, ten minutes from the bazaar. Deodars at your back, and the sun going down over row after row of hills.',
    lat: 30.6696, lon: 77.8829, alt: 2170,
    distance: '4 km from town',
    best: 'All year',
    video: 'spot-chilmiri',
    alt_text: 'A green ridge standing above the cloud, then the sun going down behind fir trees and the hills fading at dusk',
  },
  {
    id: 'tiger',
    name: 'Tiger Falls',
    tag: 'Fall asleep to water',
    body: 'A single white column dropping into a green pool, in oak and rhododendron forest. It is the lowest and warmest spot we use, good when the ridges are frozen.',
    lat: 30.7049, lon: 77.8939, alt: 1395,
    distance: '20 km by road, then a short walk',
    best: 'September to June',
    video: 'spot-tiger', tall: true,
    alt_text: 'A tall white waterfall dropping into a pool in thick green forest, seen from across the gorge and then up close',
  },
  {
    id: 'deoban',
    name: 'Deoban',
    tag: 'The Himalayan wall',
    body: 'A rough forest road climbs through deodar to about 2,865 m, where the trees open on the high peaks. On a clear morning you see one long line of snow.',
    lat: 30.7519, lon: 77.8686, alt: 2865,
    distance: '13 km from town, forest permit needed',
    best: 'April to November',
    video: 'spot-deoban',
    alt_text: 'Dark forested ridges under a line of snow peaks, a high peak close up, and cloud filling the valley at first light',
  },
  {
    id: 'lokhandi',
    name: 'Lokhandi',
    tag: 'Where the snow lands',
    body: 'The snow point on the Tyuni road. After a good fall the road turns into a white corridor of deodars, and this is the place every report names first.',
    lat: 30.7575, lon: 77.8080, alt: 2545,
    distance: '18 km from town',
    best: 'January and February for snow',
    video: 'spot-lokhandi',
    alt_text: 'A car rounding a bend on a snowy mountain road, a forested mountainside above the cloud, and a snow slope with footprints',
  },
  {
    id: 'budher',
    name: 'Budher and Moila Top',
    tag: 'Meadow and caves',
    body: 'A 2.5 km walk through deodar forest ends on a rolling meadow with a small wooden temple on top and limestone caves at its edge. Camp sits in the trees below; the meadow stays open.',
    lat: 30.7744, lon: 77.7901, alt: 2760,
    distance: '22 km from town, then a 2.5 km walk',
    best: 'April to June, September to November',
    video: 'spot-budher',
    alt_text: 'A bright green meadow on a ridge among forested hills, horses grazing on it, and one horse standing in the flowers',
  },
  {
    id: 'kanasar',
    name: 'Kanasar',
    tag: 'The old deodars',
    body: 'Very old, very wide deodar trees stand around a small forest temple and a clearing. You camp in their shade, on a floor of needles.',
    lat: 30.7799, lon: 77.8331, alt: 2180,
    distance: '26 km from town',
    best: 'March to November',
    video: 'spot-kanasar',
    alt_text: 'A steep forested mountainside in mist, conifers above a valley with ridges beyond, and old trees standing on a slope',
  },
];

// Temperatures are rough night lows and day highs in °C, from ten years of reanalysis data for the town.
export const SEASONS = [
  {
    id: 'winter', name: 'Winter', months: 'December to February', line: 'Snow on the deodars',
    temp: [-1, 11],
    body: 'Snow comes a few times each winter, mostly in January and February, and lies longest on the high ground at Lokhandi and Deoban. Days are bright and cold, nights dip below zero. We add a second layer under your sleeping bag and keep the fire going late.',
    bring: 'Thermals, a down jacket, waterproof shoes',
    video: 'snowfall', img: 'season-winter', ambient: 'snow',
    alt_text: 'Snow falling through fir trees in fog',
  },
  {
    id: 'spring', name: 'Spring', months: 'March to June', line: 'Buransh in bloom',
    temp: [8, 23],
    body: 'In March and April the rhododendron trees flower red across the slopes and the meadows come back green. By May the plains are baking and it is still jacket weather up here. The easiest season for a first camp.',
    bring: 'A light jacket for the evening',
    img: 'season-spring', ambient: 'petals',
    alt_text: 'A rhododendron tree covered in red flowers above a green valley',
  },
  {
    id: 'monsoon', name: 'Monsoon', months: 'July to September', line: 'Clouds below you',
    temp: [14, 22],
    body: 'The forest is at its greenest and cloud fills the valleys under the ridge. It rains most days in July and August, so we pitch on drained ground near the road and run fewer spots.',
    bring: 'A rain jacket, shoes with grip',
    img: 'season-monsoon', ambient: 'rain',
    alt_text: 'Deodar trees standing in thick monsoon mist on a hillside',
  },
  {
    id: 'autumn', name: 'Autumn', months: 'October and November', line: 'The clearest peaks',
    temp: [5, 18],
    body: 'The driest months of the year. The rain has washed the air clean and the Himalayan range stands out sharper than at any other time. Cold mornings, warm sun, almost no cloud.',
    bring: 'A fleece and a warm cap',
    img: 'season-autumn', ambient: 'leaves',
    alt_text: 'A long line of snow peaks beyond blue ridges, seen through deodar trees',
  },
];

export const STEPS = [
  { t: 'Pick a spot and your dates', d: 'Tell us where and when. We confirm the same day.' },
  { t: 'We pitch before you arrive', d: 'Tent, bedding, kitchen and fire pit are standing by the time you reach.' },
  { t: 'You turn up with a backpack', d: 'Warm clothes, a torch, your people. Nothing else to carry.' },
  { t: 'We pack it all out', d: 'When you leave, so does the camp. Nothing stays on the mountain.' },
];

export const KIT = [
  { icon: 'tent', t: 'A tent, already pitched', d: 'Weatherproof dome tents for two or three people.' },
  { icon: 'bag', t: 'Sleeping bag and mat', d: 'Winter-rated bags on thick foam, with a blanket and pillow.' },
  { icon: 'lantern', t: 'Light', d: 'A solar lantern in every tent and lamps around camp.' },
  { icon: 'water', t: 'Drinking water', d: 'Filtered and refilled, so bring a bottle, not a crate.' },
  { icon: 'toilet', t: 'A clean toilet tent', d: 'Private, set a short walk from where you sleep.' },
  { icon: 'aid', t: 'Someone local on call', d: 'A camp host who knows the hill, with a first-aid kit.' },
];

export const MEALS = [
  { icon: 'thali', t: 'Dinner and breakfast', d: 'Cooked at camp and served hot.' },
  { icon: 'kettle', t: 'Chai through the evening', d: 'The kettle stays on.' },
  { icon: 'fire', t: 'A bonfire', d: 'Wherever, and whenever, fires are allowed.' },
];

export const FAQS = [
  { q: 'Can I really pitch anywhere?',
    a: 'Almost. You choose from spots we have already scouted, and we only set up where camping is permitted. Forest land needs the Forest Department to say yes, so we sort that out before you arrive.' },
  { q: 'How cold does it get?',
    a: 'In winter, nights dip below zero on the ridges. The sleeping bags are rated for it and we add an extra layer underneath. From March to November a fleece is usually enough.' },
  { q: 'Will there always be a bonfire?',
    a: 'Wherever fires are allowed. Mid-February to mid-June is forest-fire season in Uttarakhand, so at forest spots we may cook on a stove and skip the open fire.' },
  { q: 'What about toilets and washing?',
    a: 'Every camp has a private toilet tent and water for washing. Hot water is heated in the morning.' },
  { q: 'How do I get to Chakrata?',
    a: 'It is about 90 km from Dehradun by road, usually three hours. From Delhi it is roughly 300 km, seven to nine hours, or a train to Dehradun and a taxi up. We send the exact meeting point once your dates are confirmed.' },
  { q: 'Who can visit?',
    a: 'Chakrata is a military cantonment and access for foreign nationals is restricted, so for now we can host Indian nationals only. Carry a government photo ID; there are checkpoints on the way up.' },
];

// Shown in the footer. Stock photos stand in until the team has photographs of its own camps.
export const CREDITS = [
  ['Himalayan range in autumn, and relit for dawn in the footer', 'Ashish Gupta', 'Wikimedia Commons, CC BY 2.0'],
  ['Tents on a ridge', 'Jimmy Liu', 'Unsplash'],
  ['View from inside a tent', 'Marcus Lenk', 'Unsplash'],
  ['Tent under the Milky Way', 'Raghav Yadav', 'Unsplash'],
  ['Lit tent at night', 'Yash Raut', 'Unsplash'],
  ['Rhododendron', 'rohan shah', 'Unsplash'],
  ['Deodars in mist', 'Asha Pradhan', 'Unsplash'],
  ['Rajma-chawal', 'Paul', 'Unsplash'],
  ['Maggi', 'Kaushal Premlani', 'Unsplash'],
  ['All video, including the films of the six spots', 'Mixkit', 'Mixkit free licence'],
];
