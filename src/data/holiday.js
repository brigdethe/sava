const image = name => `/assets/final/holiday-cutout-${name}.webp`;
// Sample color previews use the existing isolated garment artwork.
export const holidayProducts = [
  { id:"holiday-cotton-shirt", position:1, name:"Relaxed Cotton Shirt", price:89, image:image("shirt"), variants:[
    {name:"Ivory",color:"#e9e3d6",filter:"none"},
    {name:"Sage",color:"#939b7d",filter:"sepia(.7) saturate(.65) hue-rotate(35deg) brightness(.82)"},
  ]},
  { id:"holiday-midi-dress", position:2, name:"Everyday Midi Dress", price:195, image:image("dress"), variants:[
    {name:"Burgundy",color:"#692335",filter:"none"},
    {name:"Black",color:"#292829",filter:"grayscale(1) brightness(.55)"},
  ]},
  { id:"holiday-crewneck", position:3, name:"Essential Crewneck", price:59, image:image("sweatshirt"), variants:[
    {name:"Navy",color:"#242d3e",filter:"none"},
    {name:"Forest",color:"#344a40",filter:"hue-rotate(275deg) saturate(.65)"},
  ]},
  { id:"holiday-everyday-tee", position:5, name:"Everyday Tee", price:69, image:image("tee"), variants:[
    {name:"Black",color:"#222322",filter:"none"},
    {name:"Charcoal",color:"#535552",filter:"brightness(1.65)"},
  ]},
  { id:"holiday-trousers", position:6, name:"Relaxed Trousers", price:180, image:image("trousers"), variants:[
    {name:"Charcoal",color:"#41413d",filter:"none"},
    {name:"Olive",color:"#555942",filter:"sepia(.65) saturate(.65) hue-rotate(12deg)"},
  ]},
].map(product => ({
  ...product,
  originalPrice:null,
  discount:0,
  departments:product.position===2?["Women"]:["Men","Women","Unisex"],
  variants:product.variants.map(variant=>({...variant,image:product.image})),
}));
