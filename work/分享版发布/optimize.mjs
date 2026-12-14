import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from '/Users/yummywang/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.cjs'
const root=process.cwd()+'/dist/client'
if(!root.includes('/sites/huolong-studio-4208/'))throw Error('Only the 4208 deployment copy may be processed')
const files=(await fs.readdir(root,{recursive:true})).filter(f=>/\.(jpe?g|png)$/i.test(f))
let size=0,before=0,changed=0
async function optimize(f){
 const filename=path.join(root,f)
 const bytes=await fs.readFile(filename)
 before+=bytes.length
 const png=/\.png$/i.test(f)
 if(bytes.length<32000){size+=bytes.length;return}
 const image=sharp(bytes)
 const info=await image.metadata()
 if((info.pages||1)>1){size+=bytes.length;return}
 const banner=info.width/info.height>2.65
 const max=process.env.SMALL?660:960
 const pipeline=image.rotate().resize({width:banner?1760:max,height:banner?1000:Math.round(max*1.24),fit:'inside',withoutEnlargement:true})
 const output=await (png?pipeline.png({palette:true,quality:76,effort:4,colours:192,dither:0.38}):pipeline.jpeg({quality:process.env.SMALL?68:75,mozjpeg:true})).toBuffer()
 if(output.length<bytes.length){
   await fs.writeFile(filename,output);changed++
 }
 size+=Math.min(bytes.length,output.length)
}
await Promise.all(Array.from({length:5},async()=>{while(files.length)await optimize(files.pop())}))
console.log({before,size,changed})
