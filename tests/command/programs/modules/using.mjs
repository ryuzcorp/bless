// `using` at the top of a module, and classes that extend what the platform has.
import value, { log, later, Named } from './using_all.mjs';

console.log(log, value(), later, new Named().name);

class Address extends URL {
    get first() { return this.searchParams.get('x'); }
}
const address = new Address('http://a.b/c?x=1');
console.log(address.first, address.host, address instanceof Address, address instanceof URL);
class Query extends URLSearchParams {
    one() { return this.get('a'); }
}
console.log(new Query('a=2').one());
class Code extends Function {
    twice() { return this() * 2; }
}
console.log(new Code('return 21').twice());
