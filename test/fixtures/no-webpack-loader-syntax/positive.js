const style = require("style-loader!./styles.css");
import handler from "babel-loader!./handler.js";
const template = await import("!raw-loader!./template.html");
const themed = require("css-loader?modules!./theme.css");
export { config } from "json-loader!./config.json";
