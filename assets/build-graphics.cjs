// From a clean dependency directory install three@0.174.0 and esbuild@0.28.2.
// Then run node build-graphics.cjs. It bundles unmodified three.js into graphics.js.
const fs=require("node:fs"), path=require("node:path"), esbuild=require("esbuild");
const root=process.env.ATLAS_THREE_DIR || path.dirname(path.dirname(require.resolve("three")));
const {version}=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
if(version!=="0.174.0") throw Error("Re-test the anatomy view before changing three.js versions.");
const output=esbuild.buildSync({
  absWorkingDir:__dirname,entryPoints:["graphics-entry.js"],write:false,bundle:true,minify:true,format:"iife",
  platform:"browser",target:["es2022"],legalComments:"none",
  alias:{"three/addons":path.join(root,"examples/jsm"),"three":path.join(root,"build/three.module.js")}
}).outputFiles[0].text;
fs.writeFileSync(path.join(__dirname,"graphics.js"),"/*! three.js r174 © 2010-2025 three.js authors. MIT. Bundled unmodified by esbuild. */\n"+output.replace(/<\/script/gi,"<\\/script"));
console.log("Graphics bundle built.",output.length,"JS characters");
