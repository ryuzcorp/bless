// What is of a module that Bless leaves out can be named, and asked about, as long as nobody calls it.
import { createServer, Http2ServerRequest } from "node:http2";
import http2 from "node:http2";
console.log({} instanceof Http2ServerRequest, {} instanceof http2.Http2ServerResponse, typeof createServer);

import { url } from "node:inspector";
console.log(url());
