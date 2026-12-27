// From a clean dependency directory install pdfjs-dist@5.4.296 and esbuild@0.28.2.
// Then run node build-documents.cjs. No package install, report or file upload happens here.
const fs=require("node:fs"), path=require("node:path"), esbuild=require("esbuild");
const root=process.env.ATLAS_PDF_DIR || path.dirname(require.resolve("pdfjs-dist/package.json"));
const {version}=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
if(version!=="5.4.296") throw Error("Re-test the reader before changing PDF.js versions.");
const notices=[
  "PDF.js "+version+" · Copyright 2024 Mozilla Foundation · Apache License 2.0",
  "Browser builds bundled and minified with esbuild. Includes the PDF.js worker running in process.",
  fs.readFileSync(path.join(root,"LICENSE"),"utf8")
].join("\n");
const output=esbuild.buildSync({
  absWorkingDir:__dirname,entryPoints:["document.js"],write:false,bundle:true,minify:true,format:"iife",
  platform:"browser",target:["es2022"],legalComments:"inline",define:{"import.meta.url":'""'},
  alias:{"pdfjs-dist":path.resolve(root)}
}).outputFiles[0].text;
fs.writeFileSync(path.join(__dirname,"document-bundle.js"),"/*! PDF.js "+version+" © Mozilla Foundation. Apache-2.0. Bundled with its worker by esbuild. */\n"+output.replace(/<\/script/gi,"<\\/script"));
fs.writeFileSync(path.join(__dirname,"document-license.txt"),notices);
console.log("Document bundle built.",output.length,"JS characters");

