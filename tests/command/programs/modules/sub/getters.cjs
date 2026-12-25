// What an import sees of these is what Node guesses from the text.
const path = require("path");
Object.defineProperty(exports, "plain", { enumerable: true, get: function () { return path.sep; } });
Object.defineProperty(exports, "value", { value: 2 });
Object.defineProperty(exports, "loud", { get() { console.log("read"); return 3; } });
