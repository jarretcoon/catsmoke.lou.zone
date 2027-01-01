// The OpenStreetMap ids a hand-made landmark has taken over. The generic Strip builder (world/realBuildings.ts) skips every outline listed here, and
// the building:parts inside it, so a landmark is never drawn twice. One line per landmark, added by whoever builds it, with its name:
//
//     'way/27858544', // Luxor pyramid (src/districts/<file>)
//
// Until a landmark is listed, the generic version stands in for it.
import { CHAIN_IDS } from './chainIds.ts';
import { INN_IDS } from './innIds.ts';
import { MOTEL_IDS } from './motelRowIds.ts';

export const HERO_IDS: ReadonlySet<string> = new Set<string>([
  ...CHAIN_IDS, // the chain restaurants, drugstores and corner stores (chains)
  ...MOTEL_IDS, // the old motels of the Boulevard before Charleston (motelRow)
  ...INN_IDS, // the hotels, inns and houses of heroInns.district.ts
  'way/204670739', // The Arts Factory's long front on Charleston (artsDistrict)
  'way/1343929433', // the house with the postcard wall, Main and Colorado (artsDistrict)
  'way/135457469', // The Strat tower (heroStrat)
  'way/135456188', // The Strat casino base (heroStrat)
  'way/543641711', // The Strat hotel (heroStrat)
  'way/503324066', // The Strat thrill rides (heroStrat)
  'relation/19113799', // the Rebel gas station's roof (gasStations)
  'way/1017043176', // the 7-Eleven gas station's roof (gasStations)
  'way/1126369508', // the Chevron gas station's roof (gasStations)
  'way/1236461093', // the Chevron gas station's roof (gasStations)
  'way/1417944975', // the Arco gas station's roof (gasStations)
  'way/273166531', // the Texaco gas station's roof (gasStations)
  'way/273763117', // the Shell gas station's roof (gasStations)
  'way/316303729', // the Arco gas station's roof (gasStations)
  'way/364840692', // the Circle K gas station's roof (gasStations)
  'way/431497409', // the Standard gas station's roof (gasStations)
  'way/457939125', // the Shell gas station's roof beside Mandalay Bay (gasStations)
  'way/587553853', // the Arco gas station's roof (gasStations)
  'way/626439201', // the Chevron gas station's roof (gasStations)
  'way/725949452', // the 7-Eleven gas station's roof (gasStations)
  'way/764086491', // the Rebel gas station's roof (gasStations)
  'way/943068966', // the 7-Eleven gas station's roof (gasStations)
  'way/257307259', // In-N-Out, 4888 Dean Martin Drive (insideFood)
  'way/1236770126', // In-N-Out, 3397 West Russell Road (insideFood)
  'way/257307262', // In-N-Out, 4705 University Road (insideFood)
  'way/432534216', // the In-N-Out Company Store (innoutCompany)
  'way/432534217', // the roof over its patio (innoutCompany)
  'way/616651647', // Las Vegas City Hall (heroCityHall)
  'way/130585555', 'way/130585557', 'way/130585543', 'way/1204568211', // the World Market Center's three buildings and the Expo (heroMarket)
  'relation/19293385', 'way/1410029920', 'way/1410029921', 'way/1410022596', // the Clark County Government Center and the roofed walks round its lawn (heroCounty)
  'way/135294818', // the Smith Center for the Performing Arts (heroSmith)
  'way/182464619', // its Boman Pavilion
  'way/182464620', // the Discovery Children's Museum
  'way/484153262', // the Cleveland Clinic Lou Ruvo Center for Brain Health (heroRuvo)
  'way/38618751', // the airport's Rent-A-Car Center (rentalCenter)
  'way/133773231', // its garage (rentalCenter)
  'way/133773219', // the lobby's roof (rentalCenter)
  'way/133773224', // the roof of the west way to the garage (rentalCenter)
  'way/133773226', // the roof over the front doors (rentalCenter)
  'way/133773228', // the roof of the south way (rentalCenter)
  'way/133773234', // the roof of the north way (rentalCenter)
  'way/115773426', // The LINQ hotel tower (heroLinq)
  'way/115771295', // The LINQ casino block (heroLinq)
  'way/402543935', // LINQ Promenade, south shops (heroLinq)
  'way/402543936', // LINQ Promenade, north shops (heroLinq)
  'way/402543937', // Chayo (heroLinq)
  'way/1424252908', // the High Roller's hall (heroLinq)
  'way/402543934', // the shade roof by the High Roller (heroLinq)
  'way/1424252911', // the shelter before the High Roller's front (heroLinq)
  'way/134795273', // The Cosmopolitan, east tower (heroCityCenter)
  'way/27897905', // The Cosmopolitan, west tower (heroCityCenter)
  'way/472669744', // The Cosmopolitan, the Marquee building on the podium (heroCosmo)
  'way/1212809711', // The Cosmopolitan, podium (heroCosmo)
  'way/52175576', 'way/463856739', 'way/1436983791', // Aria's base, spa and canopy (heroAriaBase)
  'way/134930088', // Aria (heroCityCenter)
  'way/134930089', // Aria (heroCityCenter)
  'way/134930090', // Aria (heroCityCenter)
  'way/134930091', // Aria (heroCityCenter)
  'way/134930092', // Aria (heroCityCenter)
  'relation/20214578', // Vdara (heroCityCenter)
  'way/115766962', // Flamingo tower (heroFlamingo)
  'way/115766957', // Flamingo north tower (heroFlamingo)
  'way/115766969', // Flamingo stub (heroFlamingo)
  'way/116761035', // Flamingo Strip front (heroFlamingo)
  'way/116761428', // Flamingo casino block (heroFlamingo)
  'way/27727145', // Treasure Island tower (heroTreasureIsland)
  'way/33959894', // Treasure Island casino (heroTreasureIsland)
  'way/180771078', // Treasure Island cove village (heroTreasureIsland)
  'way/543638190', // Treasure Island, the cove's cliff and the corner shops (heroTreasureIsland)
  'way/543638185', // Sirens' Cove, the ship by the bridge (heroTreasureIslandCove)
  'way/543638206', // Sirens' Cove, the ship by the cliff (heroTreasureIslandCove)
  'way/180771079', // Treasure Island cove shop (heroTreasureIsland)
  'way/1468774558', // Hard Rock guitar tower (heroGuitar)
  'way/180584255', // Fashion Show mall (heroFashionShow)
  'way/1421449927', // Fashion Show curved front (heroFashionShow)
  'relation/19447588', // Fashion Show's Cloud (heroFashionShow)
  'way/115661793', // New York-New York (heroNyny)
  'way/29709970', // New York-New York self parking (heroNyny)
  'way/115661804', // New York-New York's Boulevard sign (heroNyny)
  'way/116770006', // Hotel MGM Grand Las Vegas (heroMgm)
  'way/27897908', // MGM Grand Garden Arena (heroMgm)
  'way/95223224', // The Signature at MGM Grand Tower I (heroMgm)
  'way/95223232', // The Signature at MGM Grand Tower II (heroMgm)
  'way/95223231', // The Signature at MGM Grand Tower III (heroMgm)
  'relation/6022477', // The Mansion at MGM Grand (heroMgm)
  'way/160585815', // the Peppermill (heroPeppermill)
  'way/567194734', // the long roof over the restaurants at The Park (heroThePark)
  'way/564120640', // Guardian Angel Cathedral (heroCathedral)
  'way/1023100979', // Topgolf (heroTopgolf)
  'way/52134170', // the Waldorf Astoria's podium with Whataburger (heroWaldorf)
  'way/1468590525', // the A's ballpark, half built (heroBallpark)
  'way/27897909', // Showcase, the bottle to Lids (heroShowcase)
  'way/115649937', // Hard Rock Cafe, Ross (heroShowcase)
  'way/115649938', // Target, Burlington (heroShowcase)
  'way/181282568', // Best Western Plus Casino Royale (heroRoyale)
  'way/345534561', // McDonald's behind the arch (heroRoyale)
  'way/313625620', // the garage behind them (heroRoyale)
  'way/115672893', // Caesars Palace Hotel and Casino (heroCaesars)
  'way/34068416', // The Forum Shops at Caesars (heroCaesars)
  'way/134944648', // Palace Tower (heroCaesars)
  'way/1176928048', // Augustus Tower (heroCaesars)
  'way/126267789', // Octavius Tower (heroCaesars)
  'way/134949098', // Julius Tower (heroCaesars)
  'way/134949101', // Julius Tower Extension (heroCaesars)
  'way/134949102', // Forum Tower (heroCaesars)
  'way/134949402', // NOBU Hotel Las Vegas (heroCaesars)
  'way/134949710', // Caesars Palace Self Parking (heroCaesars)
  'way/134949713', // Caesars Palace Self Parking (heroCaesars)
  'way/135459231', // Caesars Palace Self Parking (heroCaesars)
  'way/364846541', // the Absinthe tent (heroCaesars)
  'way/180831020', // the round temple by the Colosseum drive (heroCaesarsCorner)
  'way/115672897', // Caesars Palace's corner block (heroCaesars)
  'way/34000287', // Gordon Ramsay's Hell’s Kitchen (heroCaesars)
  'way/1168129083', // Caesars Palace's porte-cochere roof (heroCaesars)
  'way/30618090', // Venetian Tower (heroVenetian)
  'way/30424125', // Palazzo Tower (heroVenetian)
  'way/111322067', // Venezia Tower (heroVenetian)
  'way/43875964', // The Campanile (heroVenetian)
  'relation/7770314', // The Venetian Las Vegas (heroVenetian)
  'way/180584269', // The Palazzo (heroVenetian)
  'way/180584267', // the canopy over the Palazzo's drive (heroPalazzo)
  'way/111367819', // Venetian Expo (heroVenetian)
  'way/33996627', // the Venetian's library front (heroVenetian)
  'way/115776190', // the Venetian's porte-cochere (heroVenetian)
  'way/976405284', // Sphere (heroSphere)
  'way/128622185', // Harrah's Las Vegas (heroHarrahs)
  'way/111367828', // Harrah's low block (heroHarrahs)
  'way/128632721', // Harrah's low block (heroHarrahs)
  'way/128632722', // Harrah's low block (heroHarrahs)
  'way/205501268', // Wynn Las Vegas (heroWynn)
  'way/27910891', // Encore Las Vegas (heroWynn)
  'way/111322055', // Wynn's casino (heroWynn)
  'way/135291730', // Encore (heroWynn)
  'way/111322083', // Wynn and Encore's low block (heroWynn)
  'way/156626862', // Encore's low block (heroWynn)
  'way/128266659', // Encore Self Parking (heroWynn)
  'way/111348710', // the bed on the Wynn's corner (wynnBed)
  'way/972129019', // Resorts World Las Vegas (heroResorts)
  'way/972129022', // Resorts World Theatre (heroResorts)
  'way/972129020', // Resorts World's north block (heroResorts)
  'way/27831695', // Park MGM tower (heroParkMgm)
  'way/115080290', // Park MGM casino (heroParkMgm)
  'way/364489406', // T-Mobile Arena (heroParkMgm)
  'way/133879585', // Park MGM Self Parking (heroParkMgm)
  'way/27858544', // Luxor: Luxor Las Vegas (src/districts/heroLuxor.district.ts)
  'way/118344867', // Luxor (src/districts/heroLuxor.district.ts)
  'way/118344868', // Luxor (src/districts/heroLuxor.district.ts)
  'way/118344869', // Luxor (src/districts/heroLuxor.district.ts)
  'way/118344870', // Luxor (src/districts/heroLuxor.district.ts)
  'way/136520122', // Luxor (src/districts/heroLuxor.district.ts)
  'way/399368723', // Luxor (src/districts/heroLuxor.district.ts)
  'relation/8086330', // Excalibur: Excalibur Hotel & Casino (src/districts/heroExcalibur.district.ts)
  'way/114866100', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/114977805', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/114977810', // Excalibur: Excalibur North (src/districts/heroExcalibur.district.ts)
  'way/399352452', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352453', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352454', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352455', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352456', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352457', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352458', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352459', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352460', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352461', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352462', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352463', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352464', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352465', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352466', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352467', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352468', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352469', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352470', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352471', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/399352472', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/567108272', // Excalibur (src/districts/heroExcalibur.district.ts)
  'way/27831697', // Paris: Le Boulevard At Paris (src/districts/heroParis.district.ts)
  'way/27831699', // Paris: Eiffel Tower (src/districts/heroParis.district.ts)
  'way/33974140', // Paris: Paris Las Vegas (src/districts/heroParis.district.ts)
  'way/114697072', // Paris (src/districts/heroParis.district.ts)
  'way/114697073', // Paris (src/districts/heroParis.district.ts)
  'way/114697074', // Paris: Arc de Triomphe (src/districts/heroParis.district.ts)
  'way/114722037', // Paris (src/districts/heroParis.district.ts)
  'way/364846544', // Paris: Paris Balloon (src/districts/heroParis.district.ts)
  'way/1424222077', // Paris: Alexxa's (src/districts/heroParisTerrace.district.ts)
  'way/1424222078', // Paris: Hexx
  'way/1424222079', // Paris: Beer Park
  'relation/1599958', // Bellagio: Bellagio (src/districts/heroBellagio.district.ts)
  'way/25723909', // Bellagio: Bellagio Las Vegas (src/districts/heroBellagio.district.ts)
  'way/111367834', // Bellagio: "O" Theatre (src/districts/heroBellagio.district.ts)
  'way/114714408', // Bellagio (src/districts/heroBellagio.district.ts)
  'way/114716305', // Bellagio (src/districts/heroBellagio.district.ts)
  'way/114716306', // Bellagio (src/districts/heroBellagio.district.ts)
  'way/114719020', // Bellagio (src/districts/heroBellagio.district.ts)
  'way/114719021', // Bellagio (src/districts/heroBellagio.district.ts)
  'way/114719022', // Bellagio (src/districts/heroBellagio.district.ts)
  'way/114719023', // Bellagio (src/districts/heroBellagio.district.ts)
  'way/532400109', // Bellagio (src/districts/heroBellagio.district.ts)
  'way/1431583956', // Bellagio (src/districts/heroBellagio.district.ts)
  'way/135332959', // Circus Circus Las Vegas (heroCircus)
  'way/135332960', // Circus Circus west annex (heroCircus)
  'way/135332958', // Circus Circus north annex (heroCircus)
  'way/135448016', // The Adventuredome (heroCircus)
  'way/180250495', // Slots-A-Fun (heroCircus)
  'way/135453935', // Sahara Las Vegas (heroSahara)
  'way/276426484', // Sahara Alexandria Tower (heroSahara)
  'way/543642782', // Sahara south block (heroSahara)
  'way/395428060', // Sahara bridge over Paradise Road (heroSahara)
  'way/1424222051', // BLVD Las Vegas (heroBlvd)
  // Planet Hollywood and the Miracle Mile (heroPlanet)
  'relation/1606512', 'way/134921373', 'way/134921371', 'way/134921379', 'way/115670770', 'way/115670777',
  'way/1255028419',
  // the Horseshoe and the Grand Bazaar (heroHorseshoe)
  'way/116867081', 'way/27897921', 'way/115673549', 'way/543422869', 'way/839503453', 'way/983892276',
  'way/1254249180', 'way/1254249181', 'way/1254249182', 'way/1254249183', 'way/1254249184', 'way/1254249185',
  'way/1254249190', 'way/839503452', 'way/839503455', 'way/839470825',
  'way/133903810', // Bali Hai's clubhouse (golfClub)
  // the Vanderpump Hotel (heroCromwell)
  'way/61239326', 'way/543423255',
  'way/52134608', // The Shops at Crystals (heroCrystals)
  // Fontainebleau (heroFontainebleau)
  'way/134068317', 'way/134068318', 'way/543641007',
  'way/567108265', // the Mandalay Bay Tram's platform at the Excalibur (rail)
  // the Las Vegas Monorail's stations (rail)
  'way/1557762828', 'way/1243659189', 'way/395437079', 'way/395437078', 'relation/19589022', 'way/134689730',
  // two footbridge lift shafts OpenStreetMap also maps as little buildings (stripBridges draws the lifts)
  'way/1421481079', 'way/1421481101',
  // the Thomas & Mack Center and the Cox Pavilion (heroArena)
  'way/27146787', 'way/27146829',
  // Downtown Container Park: its shops, its dome and the roof by the gate (heroContainerPark)
  'way/1380168248', 'way/1380168249', 'way/1380168250', 'way/1380168251', 'way/397861232', 'way/397861233',
  'way/397861234', 'way/397861235', 'way/397861236', 'way/397861237', 'way/397861238', 'way/397861239',
  'way/397861240', 'way/397861241', 'way/397861242', 'way/397861243', 'way/397861244', 'way/397861245',
  'way/397861247', 'way/397861249', 'way/397861250', 'way/479815108', 'way/479815110',
  // the Downtown Las Vegas Events Center: its stage, the sheds behind it, its bars, and the tent that is up on other nights (heroEventsCenter)
  'way/1509389720', 'way/1509389721', 'way/1509389722', 'way/1509389723', 'way/1509389724', 'way/1509389725', 'way/1509389726',
  'way/983804135',
  // Graceland; A Little White Wedding Chapel with its tunnel; Bliss; the Chapel of the Flowers (heroChapelsPlan)
  'way/810514599', 'way/364846587', 'way/364846586', 'way/364846588', 'way/364845197',
  'way/1372464384', 'way/316303726', 'way/364845143', 'way/364845145',
  // Hilton Grand Vacations Club on the Boulevard; Sky Las Vegas (heroNorthTowersPlan)
  'relation/6138877', 'way/543641002', 'way/134068316',
  // the convention center's West Hall, its wave of a roof, the ribbon over Paradise Road and the roofs of the Loop's West Station (heroWestHall)
  'relation/19515850', 'way/948545269', 'way/948545266', 'way/948544685', 'way/948544686',
  // its North, Central and South Halls, the covered walk that made room for the new front, and the Loop's Central Station (heroConvention, heroConventionSouth)
  'way/27925846', 'way/565876959', 'way/948550322',
  // the Westgate: its podium, its tower, the roof over its drive and the Paradise Event Center (heroWestgate)
  'way/134691921', 'way/85402000', 'way/1183910831', 'way/134687304', 'way/134687305',
  // the Trump International and the roof over its drive (heroTrumpPlan)
  'way/111380666', 'way/1582509674',
  // the Rio: its casino, both towers, the roof over its drive (heroRioPlan)
  'way/116876230', 'way/27998223', 'way/134938481', 'way/134938477', 'way/134938479', 'way/27998220', 'way/133755305',
  // Allure on Sahara Avenue, and the low house with its lobby (heroAllurePlan)
  'way/134935559', 'way/977762386',
  // the Neon Museum: the La Concha's shell and the house behind it (neonMuseumPlan)
  'way/543178410', 'way/543178405',
  // the Mob Museum and the bar in its court (mobMuseumPlan)
  'way/206128504', 'way/1380168247',
  // the Gold & Silver Pawn Shop and Pawn Plaza (pawnShopPlan)
  'way/228527745', 'way/1380168235', 'way/1380483073', 'way/1380483074',
  // the Historic Fifth Street School, the roof over its gymnasium's porch (fifthStreetPlan)
  'relation/19562016', 'way/1561244774',
  // the Lloyd D. George Courthouse, which the map calls the Foley building (courthousePlan)
  'way/130585560', 'way/206147648',
  // the Metro station south of Mandalay Bay (metroStationPlan)
  'way/364846560',
  // the Michelob Ultra Arena (ultraArenaPlan)
  'way/27858551',
  // the Las Vegas South Premium Outlets: the long mall and the three houses before it (southOutletsPlan)
  'way/38358961', 'way/1340539511', 'way/1340539512', 'way/1340539513',
  // the Las Vegas North Premium Outlets: its eighteen houses, the coffee kiosk and the sail (northOutletsPlan)
  'way/180250461', 'way/180250473', 'way/180250499', 'way/180250503', 'way/555272425', 'way/180250457', 'way/180250501',
  'way/180250459', 'way/143104890', 'way/180250456', 'way/180250504', 'way/180250471', 'way/586125650', 'way/586125854',
  'way/586125648', 'way/586125649', 'way/586125855', 'way/586125856', 'way/1426547774', 'relation/19585595',
  // Virgin Hotels Las Vegas: the casino's house, its curved tower, the two glass slabs, the gold canopy, the roof beside the drive, the terrace house and
  // the gate house in the gardens (heroVirginPlan)
  'way/133757429', 'way/133757428', 'way/133758151', 'way/1582229506', 'way/133757524', 'way/1421206066', 'way/133758066', 'way/1509415874',
  // AREA15 (heroArea15Plan)
  'way/893881007',
  // the car vending tower on Twain Avenue and the showroom it stands on (heroCarvanaPlan)
  'way/1459325603', 'way/1459325604',
  // Grand Prix Plaza (heroGrandPrixPlan)
  'way/1198427833',
  // Allegiant Stadium: the shell with its roof and the letters on it, the roofs over its north gates, its VIP and south entries, the ticket house and its porch (heroStadium)
  'way/691478555', 'way/1249542290', 'relation/17146031', 'relation/17149239', 'relation/17177156', 'relation/17177157', 'way/1246172350', 'way/1245945508', 'way/1245945509',
  // Caesars Forum (forumPlan)
  'way/762169780',
  // the Mandalay Bay Convention Center and the piece of it the map draws again (bayCenterPlan)
  'way/116660354', 'way/1037220077',
  // Neonopolis (neonopolisPlan)
  'relation/18772105',
  // the Fremont Street garage across from it (fremontGaragePlan)
  'way/132225807',
  // Ellis Island on Koval Lane: the casino, the hotel, the garage, the roofs over the drive and before the hotel's door (heroEllisIslandPlan)
  'way/100519310', 'way/238675785', 'way/442766028', 'way/442766029', 'way/1230962135',
  // The Tuscany on Flamingo Road: the casino with the hotel's lobby, the spa, the two canopies (heroTuscanyPlan)
  'way/397861154', 'way/397861155', 'way/1460752143', 'way/1460752144',
  // Silver Sevens on Paradise Road: the casino, the car park house, the motel round the pool (heroSilverSevensPlan)
  'way/308291918', 'way/381396726', 'way/381396727',
  // The OYO Las Vegas on Tropicana Avenue: the casino's house, its two towers, the roof over the drive (heroOyoPlan)
  'way/118361200', 'way/118376294', 'way/118376296', 'way/118353929',
  // The Mardi Gras on Paradise Road: the house round its court, the roof over the drive, the low house in the court (heroMardiGrasPlan)
  'way/33962963', 'way/1421907606', 'way/33963206',
  // The Hofbräuhaus on Paradise Road (heroHofbrauPlan)
  'way/111339182',
  // The Stage Door Casino on Linq Lane: the house, the roof over its walk, the awning (heroStageDoorPlan)
  'way/1423439012', 'way/1423439013', 'way/1423439015',
  // The Aztec Inn across Bob Stupak Avenue from the Strat: the casino and the motel behind it, two outlines of one (heroAztecInnPlan)
  'relation/6138874',
  // The BLVD apartments beside it, the old Holiday Motel (heroBlvdInnPlan)
  'way/364840693',
  // The Chapel of the Bells, the old Fun City Motel and the Strip Gun Club, two outlines of one (heroFunCityPlan)
  'relation/6138875',
  // The Double Down Saloon on Paradise Road at Naples Drive (heroDoubleDownPlan)
  'way/966155068',
  // the clubhouse of the Las Vegas Golf Center (heroGolfCenter.district.ts)
  'way/764238488',
  // The Gold Spike downtown: the house, the stage and the bar's hut in its yard, the yard (heroGoldSpikePlan)
  'way/204714499', 'way/1264221437', 'way/1264221438', 'way/1264221436',
  // The Cabana Bar & Casino in the Wynn's pool garden (heroCabanaPlan)
  'way/205501267',
  // The two Dotty's, on West Sahara and on South Eastern Avenue (heroDottysWestPlan, heroDottysEastPlan)
  'way/943068964', 'way/1001527858',
  // the building site the private terminals of Signature and NetJets stand on now (westAirPlan)
  'way/1125260326',
  // 5 Star Helicopter Tours' hangar (fiveStarPlan)
  'way/172577666',
  // Atlantic Aviation on Tropicana Avenue, and the roof over its drive (atlanticPlan)
  'way/297836711', 'way/1459549405', 'way/1377339098',
  // the Las Vegas Sands' hangar on Haven Street (sandsAirPlan)
  'way/531156752',
  // the Shelby museum on Ensworth Street (shelbyPlan)
  'way/172591730',
  // Town Square Park: its lawn, ponds, stands, bandstand and children's park (townSquareParkPlan)
  'way/206891151', 'way/1254246718', 'way/1254246717', 'relation/18042613', 'way/1254246713', 'way/1254246719', 'way/1254246716', 'way/206895115',
  // The Ogden, Newport Lofts, Soho Lofts downtown (downtownTowersPlan)
  'way/204144588', 'way/226572663', 'way/364846591',
  // Turnberry Towers on Karen Avenue, which the downloads had missed (turnberryTowersPlan, lostGround)
  'way/134679980', 'way/134918082',
  // Turnberry Place: its four towers, the Stirling Club, the pool house, the garage deck (turnberryPlan)
  'way/134677416', 'way/134677417', 'way/134677425', 'way/134677429', 'way/134678078', 'way/134678384', 'way/1265036420',
  // Tacos El Gordo's white corner and the plaza with the red gables (tacoCornerPlan)
  'way/276427198', 'way/331347691',
  // Viva Las Arepas and its row of shops (arepasPlan)
  'way/316303731',
  // Silver City Plaza: Ross, the three shops with 7-Eleven, Denny's, Walgreens (silverCityPlan)
  'way/160585816', 'way/160585820', 'way/1381561598', 'way/160585814',
  // Luv-It Frozen Custard (luvitPlan)
  'way/364845149',
  // the Veer Towers and the Waldorf Astoria's tower (cityTowersPlan)
  'way/52134834', 'way/52134835', 'way/52194829',
  // Elara (its outline and the two parts of it), Marriott's Grand Chateau, Polo Towers (harmonTowersPlan)
  'relation/5342155', 'way/1582512320', 'way/1582512321', 'way/276427203', 'way/27897911',
  // UNLV: Lied Library with its two parts and the canopy over its court, Artemus Ham Hall, the Judy Bayley Theatre (unlvPlan)
  'way/27525255', 'way/308289401', 'way/308289402', 'way/1314734208', 'way/129477697', 'way/129477687',
  // the Jockey Club's two houses and its lobby, Hilton's club behind the Flamingo with its porch, Park Towers with their lobby, the Wells Fargo Tower (midTowersPlan)
  'way/27897904', 'way/699020450', 'way/699020451', 'way/115768623', 'way/115768624', 'way/182464631', 'way/182464616', 'way/182464617', 'way/156624462',
  // the Platinum with its tower, the Carriage House (kovalHotelsPlan)
  'way/135298867', 'way/543423254', 'way/95223229',
  // the Westin, its tower and the pool on its roof (westinPlan)
  'way/135020970', 'way/543423252', 'way/1423439016',
  // the Wynn's convention center, its round hall and the pavilion on the lawn (wynnConventionPlan)
  'way/1085922690', 'way/1085920802', 'way/1426502733', 'way/111413431',
  // Las Vegas Harley-Davidson and its Recharge Zone (heroHarley.district.ts)
  'way/674358786', 'way/816094564',
  // Palace Station on Sahara Avenue: the casino with the bingo hall and the cinema, the tower (palaceStationPlan)
  'way/276425915', 'way/543645430', 'way/160585309', 'way/1213440758', 'way/1553042969', 'way/1421481100',
  // the Royal Resort on Convention Center Drive and its pool: torn down, its lot is bare
  'way/320330805', 'way/331347623',
]);

const CHAINS: ReadonlySet<string> = new Set([...CHAIN_IDS, ...MOTEL_IDS, ...INN_IDS]);
/** Whether a landmark lays its own ground round itself. The chains, the old motels and the inns stand on what is laid round any shop. */
export const ownsGround = (id: string): boolean => HERO_IDS.has(id) && !CHAINS.has(id);
