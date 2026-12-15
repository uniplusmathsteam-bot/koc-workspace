/* Bright-field teaching models. All detail is fixed in slide coordinates, including during focus and panning. */
function drawSpecimenField(ctx, specimen) {
    const tau = Math.PI * 2;
    const inverse = ctx.getTransform().inverse();
    const corner = inverse.transformPoint({x:0,y:0});
    const far = inverse.transformPoint({x:ctx.canvas.width,y:ctx.canvas.height});
    let seed = 249031;
    function random() { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
    function oval(x,y,a,b,colour,rotation=0) {
        ctx.beginPath();ctx.ellipse(x,y,a,b,rotation,0,tau);ctx.fillStyle=colour;ctx.fill();
    }
    function line(path,colour,width) {ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.stroke(path);}
    function vignette(path,x,y,size,centre,rim) {
        const wash=ctx.createRadialGradient(x-2,y-1,0,x,y,size);
        wash.addColorStop(0,centre);wash.addColorStop(1,rim);ctx.fillStyle=wash;ctx.fill(path);
    }
    function speckle(path,radius,amt,tint) {
        ctx.save();ctx.clip(path);
        for(let i=0;i<amt;i++)oval((random()-.5)*radius*2,(random()-.5)*radius*2,.15+random()*.5,.16+random()*.25,tint);
        ctx.restore();
    }
    function smooth(points) {
        const p=new Path2D(),last=points.at(-1);p.moveTo((last[0]+points[0][0])/2,(last[1]+points[0][1])/2);
        points.forEach(([x,y],i)=>{const n=points[(i+1)%points.length];p.quadraticCurveTo(x,y,(x+n[0])/2,(y+n[1])/2);});p.closePath();return p;
    }
    function nucleus(x,y,r,plant=false) {
        oval(x,y,r*1.22,r,plant?'#ab8354':'#647caa',-.28);
        oval(x+.15,y-.12,r*1.04,r*.85,plant?'#986b42':'#465d91',-.28);
        for(let i=0;i<12;i++){const a=random()*tau, dist=Math.sqrt(random())*r*.77;oval(x+Math.cos(a)*dist,y+Math.sin(a)*dist,.15+random()*.32,.2,plant?'#714b35':'#303f71');}
    }
    function rowHeight(row,x){return row*26+3.8*Math.sin(x/103+row*.8)+2*Math.sin(x/45-row*.4);}
    function onion(col,row) {
        const end = i => 86*i+(row%2)*36+12*Math.sin(i*2.4+row*1.7);
        const left=end(col),right=end(col+1),w=right-left,mid=left+w/2;
        const p=new Path2D();p.moveTo(left,rowHeight(row,left));
        for(let i=1;i<=12;i++){let x=left+w*i/12;p.lineTo(x,rowHeight(row,x));}
        for(let i=12;i>=0;i--){let x=left+w*i/12;p.lineTo(x,rowHeight(row+1,x));}
        p.closePath();const y=rowHeight(row,mid)+13;
        vignette(p,mid,y,w*.55,'#f2e8be',random()>.5?'#ddc88f':'#e2d29d');
        line(p,'#997f51',1.3);line(p,'#f4e3b3',.45);
        ctx.save();ctx.clip(p);
        for(let i=0;i<60;i++){const x=left+random()*w,edge=rowHeight(row,x);oval(x,edge+(random()<.5?1+random()*3:23+random()*2),.3+random()*.42,.23,'#b7a076');}
        if(random()>.24)nucleus(left+w*(.18+random()*.62),rowHeight(row,mid)+(random()>.5?5:20),2.4,true);
        ctx.restore();
    }
    function squamous(cornea) {
        const r=17+random()*10,points=[];
        for(let i=0;i<8;i++){const a=i*tau/8,d=r*(.84+random()*.38);points.push([Math.cos(a)*d*1.15,Math.sin(a)*d*.82]);}
        const p=smooth(points);
        vignette(p,0,0,r,'rgba(128,164,188,.29)','rgba(88,131,165,.41)');
        line(p,'rgba(63,95,130,.72)',.7);speckle(p,r*1.25,140,'rgba(74,111,154,.3)');
        if(random()>.52){const fold=new Path2D();fold.moveTo(...points[0]);fold.quadraticCurveTo(r*.48,0,...points[2]);line(fold,'rgba(100,130,160,.5)',.75);}
        nucleus((random()-.5)*9,(random()-.5)*6,cornea?3.9:3.2);
    }
    function stomata(){
        const pavement=smooth([[-30,-15],[-13,-29],[8,-18],[31,-27],[39,0],[29,19],[3,15],[-24,30],[-19,5]]);
        line(pavement,'#bbbba0',1);
        for(const side of [-1,1]){
            ctx.save();ctx.scale(1,side);const p=new Path2D();p.moveTo(-14,0);p.bezierCurveTo(-15,-16,15,-16,14,0);p.bezierCurveTo(11,-5,-11,-5,-14,0);p.closePath();
            vignette(p,0,-6,15,'#c8d3ab','#abb790');line(p,'#7e886a',.8);
            for(let i=0;i<6;i++){const x=-10+i*4;oval(x,-6.2*(1-x*x/185)-2,1.25,.8,'#788d50');}ctx.restore();
        }
    }
    function vessel(phloem){
        const w=phloem?13:17,h=49,p=new Path2D();
        p.moveTo(-w,-h);p.quadraticCurveTo(-w+2,0,-w,h);p.lineTo(w,h);p.quadraticCurveTo(w-2,0,w,-h);p.closePath();
        vignette(p,0,0,50,phloem?'#e6dcca':'#efe1ce',phloem?'#d6c5aa':'#d5b593');line(p,phloem?'#978268':'#ab8062',1.4);
        if(phloem){const plate=new Path2D();plate.moveTo(-w,-4);plate.lineTo(w,3);line(plate,'#a3947c',3);for(let i=0;i<7;i++)oval(-11+i*3.5,-3+i*.9,.65,.5,'#665948');
            const companion=new Path2D();companion.rect(w+1,-47,5,93);line(companion,'#98846f',.7);oval(w+3,12,1.5,4,'#84677c');
        }else{for(let y=-43;y<47;y+=9){const helix=new Path2D();helix.moveTo(-w,y);helix.bezierCurveTo(-7,y+6,8,y+4,w,y+9);line(helix,'#bb8f72',2.5);line(helix,'#d4ad90',.85);}}
    }
    const spacing={onion:[86,26],cheek:[70,68],cornea:[54,48],guard:[62,54],xylem:[37,98],phloem:[34,98],epithelial:[18,171],sperm:[81,65],ovum:[390,360]};
    const [dx,dy]=spacing[specimen]||spacing.cheek;
    for(let row=Math.floor(corner.y/dy)-2;row<=Math.ceil(far.y/dy)+2;row++){
        for(let col=Math.floor(corner.x/dx)-2;col<=Math.ceil(far.x/dx)+2;col++){
            seed=(Math.imul(row+18461,73856093)^Math.imul(col+9461,19349663))>>>0;
            if(specimen==='onion'){onion(col,row);continue;}
            ctx.save();
            const soft=['cheek','cornea','sperm','ovum','guard'].includes(specimen);
            const x=col*dx+(soft?(random()-.5)*dx*.72:0),y=row*dy+(soft?(random()-.5)*dy*.7:0);
            ctx.translate(x,y);
            if(soft)ctx.rotate((random()-.5)*tau);
            if(specimen==='cheek'||specimen==='cornea')squamous(specimen==='cornea');
            else if(specimen==='guard')stomata();
            else if(specimen==='phloem'||specimen==='xylem')vessel(specimen==='phloem');
            else if(specimen==='epithelial'){
                const h=33+random()*4,p=smooth([[-9,-h],[1,-h-2],[9,-h],[9,32],[4,36],[-9,32]]);
                vignette(p,0,0,38,'#e2d2d2','#cfb9c1');line(p,'#b8a0ae',.7);oval((random()-.5)*3,17+random()*7,3.2,6,'#8c7799');
            }else if(specimen==='sperm'){
                const tail=new Path2D();tail.moveTo(3,0);tail.bezierCurveTo(18,-2,26,11,44,4);line(tail,'#8790a1',.55);
                oval(0,0,3.3,1.85,'#77778b');oval(-1,0,1.55,1.5,'#aaa9b3');
            }else if(specimen==='ovum'){
                const p=new Path2D();p.arc(0,0,57,0,tau);vignette(p,0,0,57,'#d7c3aa','#bda88d');line(p,'#e9dac4',6);line(p,'#a39380',.9);speckle(p,58,1550,'rgba(108,88,78,.24)');
            }
            ctx.restore();
        }
    }
}
