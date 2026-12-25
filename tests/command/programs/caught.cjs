process.on("uncaughtException",e=>console.log("caught",e.message)); setTimeout(()=>console.log("alive"),1); throw new Error("x")
