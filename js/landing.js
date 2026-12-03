import { exampleKit } from "./kit.js";
import { mountSheet, autoFit } from "./common.js";
const el = document.getElementById("example");
mountSheet(el, exampleKit);
autoFit(el);
