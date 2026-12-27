/* Body Atlas offline document reader. Rebuild with build-documents.cjs.
 * All input is in-memory. Never supply user text to URLs, HTML or the console. */
import {getDocument, AnnotationMode, VerbosityLevel} from "pdfjs-dist/build/pdf.mjs";
import {WorkerMessageHandler} from "pdfjs-dist/build/pdf.worker.mjs";

// Make PDF.js use its in-process loopback worker. No worker URL is needed.
globalThis.pdfjsWorker = {WorkerMessageHandler};

const MAX_BYTES = 20 * 1024 * 1024;
const MAX_PAGES = 32;
const MAX_PIXELS = 24_000_000;
const MAX_PREVIEW = 2200;
const MAX_TEXT = 80_000;

function verifyDimensions(width, height, maxSide=10_000) {
  if (!(width>0 && height>0 && width<=maxSide && height<=maxSide && width*height<=MAX_PIXELS)) {
    throw new Error("Image is too large or invalid. Use a clear JPEG or PNG up to 24 megapixels and 10,000 pixels per side.");
  }
}

// Refuse large images before passing data to a decoder. Only accept actual PNG/JPEG headers.
function readImageHeader(bytes) {
  const dv = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(bytes.length >= 33 && dv.getUint32(0) === 0x89504e47 && dv.getUint32(4) === 0x0d0a1a0a &&
     dv.getUint32(8) === 13 && dv.getUint32(12) === 0x49484452) {
    verifyDimensions(dv.getUint32(16),dv.getUint32(20));
    for(let i=8; i+12<=bytes.length; i+=dv.getUint32(i)+12) {
      const t=dv.getUint32(i+4);
      if(t===0x6163544c) throw new Error("Use one still PNG per page.");
      if(t===0x49444154) break;
    }
    return "image/png";
  }
  if(bytes[0]===255 && bytes[1]===216) {
    let i=2;
    while(i+4<bytes.length) {
      if(bytes[i++]!==255) break;
      while(bytes[i]===255) ++i;
      if(i+3>bytes.length) break;
      const marker=bytes[i++];
      if(marker===0xda || marker===0xd9) break;
      const size=dv.getUint16(i);
      if(size<2 || i+size>bytes.length) break;
      if(marker>=0xc0 && marker<=0xcf && ![0xc4,0xc8,0xcc].includes(marker) && size>=8) {
        verifyDimensions(dv.getUint16(i+5),dv.getUint16(i+3));
        return "image/jpeg";
      }
      i+=size;
    }
  }
  throw new Error("Unsupported or damaged file. Choose a PDF, JPEG or PNG.");
}

function previewCanvas(width,height) {
  const canvas=document.createElement("canvas");
  canvas.width=Math.ceil(width);
  canvas.height=Math.ceil(height);
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx) throw new Error("This browser could not draw a preview. Try a current browser.");
  ctx.fillStyle="#fff"; ctx.fillRect(0,0,canvas.width,canvas.height);
  return {canvas,ctx};
}
function previewURL(canvas) {
  const jpg=canvas.toDataURL("image/jpeg",0.93);
  if(!jpg.startsWith("data:image/")) throw new Error("Could not prepare a preview. Try a smaller file.");
  return jpg;
}
async function decodeImage(bytes, type) {
  const blob=new Blob([bytes],{type});
  if(typeof createImageBitmap==="function") return createImageBitmap(blob,{imageOrientation:"from-image"});
  const url=URL.createObjectURL(blob);
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    return image;
  } finally { URL.revokeObjectURL(url); }
}
async function openImage(bytes) {
  const type=readImageHeader(bytes);
  const bitmap=await decodeImage(bytes,type).catch(()=>{throw new Error("Could not decode this image. Export a clear JPEG or PNG and try again.");});
  let img="",canvas;
  try {
    const {width,height}=bitmap;
    verifyDimensions(width,height);
    const scale=Math.min(1,MAX_PREVIEW/Math.max(width,height));
    const preview=previewCanvas(width*scale,height*scale);
    canvas=preview.canvas;
    preview.ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    img=previewURL(canvas);
  } finally {
    bitmap.close?.();
    if(canvas) canvas.width=canvas.height=0;
  }
  return {
    count:1,
    async page(n) {
      if(n!==1 || !img) throw new Error("This image page is unavailable.");
      return {image:img,text:""};
    },
    close(){ img=""; }
  };
}

// Content is often stored by column, in reverse order or with text fragments.
// Project glyph origins onto their text baseline, then cluster into lines.
// Delimit visually distinct cells by two spaces. These are candidates for manual review.
function pageText(items) {
  if(items.length>40_000) return "";
  let total=0;
  const groups=[[],[],[],[]];
  for(const item of items) {
    if(!item.str || !item.transform) continue;
    const str=item.str.replace(/[\0-\x1f\x7f\u00a0]/g," ").trim();
    if(!str) continue;
    if((total+=str.length)>MAX_TEXT) return "";
    const [a,b,c,d,e,f]=item.transform;
    const q=(Math.round(Math.atan2(b,a)/(Math.PI/2))+4)%4;
    const x=[e,f,-e,-f][q],y=[-f,e,f,-e][q];
    const w=Math.abs(item.width),h=Math.abs(item.height)||Math.hypot(c,d)||10;
    if(!Number.isFinite(x+y+w+h)) continue;
    groups[q].push({x,y,w,h,str});
  }
  const output=[];
  for(const group of groups) {
    if(!group.length) continue;
    group.sort((a,b)=>a.y-b.y||a.x-b.x);
    const lines=[];
    for(const part of group) {
      let line=lines[lines.length-1];
      const near=(y,h)=>Math.abs(part.y-y)<=Math.max(0.6,Math.min(part.h,h)*.34);
      // A small raised fragment can start a row. Also compare with the row's tallest fragment
      // so the rest of that row is not split away. The tolerance itself is unchanged.
      if(!line || !(near(line.y,line.h) || near(line.by,line.bh))){
        line={y:part.y,h:part.h,by:part.y,bh:part.h,parts:[]}; lines.push(line);
      } else if(part.h>line.bh){ line.by=part.y; line.bh=part.h; }
      line.parts.push(part);
    }
    for(const {parts} of lines){
      parts.sort((a,b)=>a.x-b.x);
      let s="",last=null;
      for(const p of parts) {
        if(last) {
          const gap=p.x-last.x-last.w, em=Math.min(last.h,p.h);
          // Avoid duplicating bold text printed twice at the same coordinates.
          if(p.str===last.str && Math.abs(p.x-last.x)<.35 && Math.abs(p.y-last.y)<.35) continue;
          if(gap>em*.65) s+="  ";
          else if(gap>em*.1 || gap<-.3*em) s+=" ";
        }
        s+=p.str;
        last=p;
      }
      output.push(s);
    }
  }
  const text=output.join("\n");
  return text.length<=MAX_TEXT?text:"";
}

async function readPage(pdf,n) {
  const page=await pdf.getPage(n);
  let canvas;
  try {
    const vp=page.getViewport({scale:1});
    const dim=Math.max(vp.width,vp.height);
    if(!(dim>0 && Number.isFinite(dim) && Math.min(vp.width,vp.height)>0)) throw new Error("Invalid page geometry.");
    const viewport=page.getViewport({scale:Math.min(3,MAX_PREVIEW/dim)});
    const preview=previewCanvas(viewport.width,viewport.height);
    canvas=preview.canvas;
    await page.render({canvasContext:preview.ctx,viewport,annotationMode:AnnotationMode.DISABLE,background:"#fff"}).promise;
    const image=previewURL(canvas);
    // A failed text layer still permits manual transcription from the image.
    const text=await page.getTextContent().then(c=>pageText(c.items)).catch(()=>"");
    return {text,image};
  } finally {
    if(canvas) canvas.width=canvas.height=0;
    page.cleanup();
  }
}
async function openPDF(bytes) {
  if(typeof Promise.withResolvers!=="function") throw new Error("PDF reading needs a current browser. Update your browser or use page images.");
  const task=getDocument({
    data:bytes, isEvalSupported:false, enableXfa:false, useWorkerFetch:false, useWasm:false,
    disableAutoFetch:true, disableStream:true, disableRange:true, isImageDecoderSupported:false,
    maxImageSize:MAX_PIXELS, canvasMaxAreaInBytes:32*1024*1024, verbosity:VerbosityLevel.ERRORS
  });
  let pdf;
  try { pdf=await task.promise; }
  catch(err) {
    await task.destroy().catch(()=>{});
    if(err.name==="PasswordException") throw new Error("Password-protected PDF. Open it locally and choose a permitted unlocked copy or clear page images.");
    throw new Error("Could not read this PDF. Export a fresh PDF or clear JPEG/PNG pages.");
  }
  let closed=false;
  function close(){
    if(closed) return;
    closed=true;
    return task.destroy().catch(()=>{});
  }
  if(pdf.numPages<1 || pdf.numPages>MAX_PAGES) {
    await close();
    throw new Error("Choose a PDF with 1–32 pages. Split longer documents into smaller files locally.");
  }
  return {
    count:pdf.numPages,
    async page(n){
      if(closed || !Number.isInteger(n) || n<1 || n>pdf.numPages) throw new Error("This PDF page is unavailable.");
      try { return await readPage(pdf,n); }
      catch { throw new Error("Unable to preview page "+n+". Use a clear JPEG or PNG of that page and check the original report."); }
    },
    close
  };
}
async function open(file) {
  if(!file || !file.size || typeof file.arrayBuffer!=="function") throw new Error("Select a nonempty PDF, JPEG or PNG.");
  if(file.size>MAX_BYTES) throw new Error("Choose a file no larger than 20 MiB.");
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(new TextDecoder("latin1").decode(bytes.subarray(0,1024)).includes("%PDF-")) return openPDF(bytes);
  return openImage(bytes);
}
globalThis.AtlasDocuments=Object.freeze({open});

