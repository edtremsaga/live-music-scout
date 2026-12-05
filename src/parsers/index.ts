import type { SourceParser } from "../types.js";
import { parseBakesPlace } from "./bakesPlace.js";
import { parseChateauSteMichelle } from "./chateauSteMichelle.js";
import { parseChopSuey } from "./chopSuey.js";
import { parseClimatePledge } from "./climatePledge.js";
import { parseConfiguredTodoSource } from "./configuredTodo.js";
import { parseJulesMaes } from "./conorByrne.js";
import { parseCrocodile } from "./crocodile.js";
import { parseEasyStreet } from "./easyStreet.js";
import { parseElCorazon } from "./elCorazon.js";
import { parseJazzAlley } from "./jazzAlley.js";
import { parseKexp } from "./kexp.js";
import { parseMarymoor } from "./marymoor.js";
import { parseNeumosFamily } from "./neumosFamily.js";
import { parseHiddenHall, parseNectar } from "./nectar.js";
import {
  parse1928Tap,
  parseAuroraBorealis,
  parseBlackLodge,
  parseBlueMoon,
  parseCentralSaloon,
  parseClockOut,
  parseConorByrne,
  parseDarrells,
  parseEgansBallard,
  parseGallery1412,
  parseHaynesHall,
  parseOwlAndThistle,
  parsePonoRanch,
  parseRainCityWail,
  parseShanghaiRoom,
  parseSquarespaceVenue,
  parseSubstation,
  parseTheLime,
  parseVeraProject,
  parseWamuTheater,
  parseWixVenue,
  parseZenArtsGroup
} from "./publicVenueCalendars.js";
import { parseRoyalRoom } from "./royalRoom.js";
import { parseSeaMonster } from "./seaMonster.js";
import { parseShowboxPresents } from "./showboxPresents.js";
import { parseSlims } from "./slims.js";
import { parseSkylark } from "./skylark.js";
import { parseStgCalendar } from "./stg.js";
import { parseSunset } from "./sunset.js";
import { parseTractorCalendar } from "./tractor.js";
import { parseTripleDoor } from "./tripleDoor.js";
import { parseZooTunes } from "./zooTunes.js";

export const parsers: Record<string, SourceParser> = {
  bakesPlace: parseBakesPlace,
  tap1928: parse1928Tap,
  auroraBorealis: parseAuroraBorealis,
  blackLodge: parseBlackLodge,
  blueMoon: parseBlueMoon,
  centralSaloon: parseCentralSaloon,
  clockOut: parseClockOut,
  darrells: parseDarrells,
  egansBallard: parseEgansBallard,
  gallery1412: parseGallery1412,
  haynesHall: parseHaynesHall,
  julesMaes: parseJulesMaes,
  owlAndThistle: parseOwlAndThistle,
  ponoRanch: parsePonoRanch,
  rainCityWail: parseRainCityWail,
  shanghaiRoom: parseShanghaiRoom,
  squarespaceVenue: parseSquarespaceVenue,
  substation: parseSubstation,
  theLime: parseTheLime,
  veraProject: parseVeraProject,
  wamuTheater: parseWamuTheater,
  wixVenue: parseWixVenue,
  chateauSteMichelle: parseChateauSteMichelle,
  chopSuey: parseChopSuey,
  climatePledge: parseClimatePledge,
  conorByrne: parseConorByrne,
  crocodile: parseCrocodile,
  configuredTodo: parseConfiguredTodoSource,
  tractor: parseTractorCalendar,
  sunset: parseSunset,
  royalRoom: parseRoyalRoom,
  jazzAlley: parseJazzAlley,
  kexp: parseKexp,
  marymoor: parseMarymoor,
  tripleDoor: parseTripleDoor,
  hiddenHall: parseHiddenHall,
  nectar: parseNectar,
  neumos: parseNeumosFamily,
  barboza: parseNeumosFamily,
  skylark: parseSkylark,
  seaMonster: parseSeaMonster,
  showboxPresents: parseShowboxPresents,
  easyStreet: parseEasyStreet,
  elCorazon: parseElCorazon,
  slims: parseSlims,
  stg: parseStgCalendar,
  zooTunes: parseZooTunes,
  zenArtsGroup: parseZenArtsGroup
};
