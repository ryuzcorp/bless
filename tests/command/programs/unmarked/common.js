// "import x from 'y'" in a text makes no module of it:
/*
import x from "y";
*/
module.exports = typeof require;
console.log(module.exports, require("./module.js").name);
