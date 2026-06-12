console.log("Start");
let p1 = Promise.resolve("r1");
console.log(p1);
let p2 = p1.then((res) => {console.log("p1:" + res);});
console.log(p2);
p2.then((res) => {console.log("p2:" + res);});
console.log(p2);
console.log("End");