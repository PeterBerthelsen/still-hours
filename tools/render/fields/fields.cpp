// Still Hours | continuous fields for three tides and three light studies.
#include "pigment.h"
float glow(float t){ return 1.f/(1.f+t*t*(1.f+.55f*t*t)); }
V soften(V v,float t){return mix(v,V{L(v),L(v),L(v)},t);}
struct Palette {
 unsigned seed;
 Inks colors;
 float r(int i) const {return rnd(seed+31939u*i);}
 V ink(int i) const {return colors[i%colors.size()];}
 void paint(int mode,int width,unsigned char* image) const {
  int height=width*5/8;
  bool tide=mode<3;
  int hour=mode%3;
  bool mirror=r(tide?11:12)>.62f;
  float o=r(17+mode)*180.f, wave=r(33)*6.28f;
  V sky=ink(0), shadow=ink(1),sand=colors.size()>2?ink(2):(L(sky)>L(shadow)?sky:shadow);
  V accent=colors.size()>3?ink(3):sand;
  V trace=accent;
  for(unsigned m=4;m<colors.size();++m)trace=mix(trace,ink(m),1.f/(m-2));
  V paper={249,244,234},slate={32,33,47};
  V water=soften(mix(sky,shadow,.16f),.23f);
  V warm=soften(mix(sand,trace,.18f),.20f);
  V deep=soften(mix(shadow,sky,.34f),.18f);
  V light=mix(warm,paper,.64f);
  V dark=mix(deep,slate,.53f);
  V top,mid,base;
  if(hour==0){
   top=mix(water,paper,.61f);mid=mix(water,paper,.35f);base=mix(light,deep,.19f);
  } else if(hour==1){
   top=mix(mix(water,accent,.26f),paper,.42f);mid=mix(mix(water,deep,.25f),paper,.24f);base=mix(warm,deep,.41f);
  } else {
   top=mix(mix(warm,water,.54f),slate,.17f);mid=mix(water,deep,.46f);base=mix(water,slate,.69f);
  }
  float start=.38f+.15f*r(1),mouth=.37f+.27f*r(2),bend=.072f+.093f*r(3);
  float door=.77f+.104f*r(4), reveal=.032f+.038f*r(5),jamb=min(.998f,door+reveal+.052f+.072f*r(7));
  float lintel=.095f+.218f*r(6),rise=.19f+.37f*r(9),step=.745f+.078f*r(10);
  float slant=.012f+.035f*r(20), stepH=.063f+.020f*r(21);
  float beam=.36f+.39f*r(24),phase=.04f+.12f*r(28);
  int nx=width/2,ny=height/2;
#ifdef __wasm__
  static V scanlines[2][1281];
  V* prev=scanlines[0];
  V* row=scanlines[1];
#else
  vector<V> prev(nx+1),row(nx+1);
#endif
  for(int j=0;j<=ny;j++){
   float y=float(j)/ny;
   float t=sat((y-start)/(1.06f-start));
   float skew=.03f+.235f*r(79);
   float channel=mouth*sq(1-t)+bend*sinf(t*(6.7f+4*r(58))+phase*6)*(.37f+.66f*t)+skew*t;
   channel+=.055f*sinf(t*4.f+wave)*t;
   float breadth=.003f+(.057f+.113f*r(89))*t*t+.019f*t;
   for(int i=0;i<=nx;i++){
    float x=float(i)/nx;
    float wash=fb(x*4+o,y*2.7f,5);
    float tooth=fb(x*27+o,y*18-o,4);
    float rough=wash*.6f+tooth*.28f;
    V c;
    if(tide){
     float brush=fb(x*5+o,85*y+.6f*wash,3);
     float surface=y+.019f*wash+.003f*brush+.016f*(x-.5f);
     float horizon=.16f+.1f*r(35);
     c=mix(top,mid,ss(-.13f,.56f,surface));
     c=mix(c,base,ss(.37f,1.13f,surface));
     c=mix(c,light,(hour==2?.13f:.25f)*glow((surface-horizon)/.12f)*glow((x-.28f)/.46f));
     c=mix(c,trace,.035f*(1+brush)*ss(.12f,.52f,y));
     if(hour==0){
      float u=x-channel+.0008f*brush+.006f*wash;
      float dist=abs(u)-breadth;
      float wet=ss(-.0025f,.006f,dist), fall=ss(start-.028f,start+.102f,y);
      float bank=ss(.37f,.06f,dist)*ss(.055f,.0f,-dist);
      V bed=mix(light,warm,.34f+.12f*wash);
      V shoal=mix(c,bed,ss(.25f,.94f,surface-.09f*x)*(.68f+.18f*wash));
      shoal=mix(shoal,light,(.37f+.17f*rough)*bank*fall);
      shoal=mix(shoal,deep,.22f*glow(dist/.014f)*fall);
      V stream=mix(water,paper,.26f+.20f*(1-t)+.035f*brush);
      c=mix(shoal,stream,(1-wet)*fall*(.52f+.45f*t));
      c=mix(c,light,.38f*ss(.85f,1.f,y)*ss(.05f,.67f,dist));
     } else if(hour==1) {
      float pivot=.47f+.13f*r(37);
      for(int b=0;b<2;b++){
       float v=y-pivot-b*.051f;
       float bendX=.028f+b*(.1f+.09f*r(29))+(.60f+1.3f*r(30)) * sq((v-.106f)*(1.68f+.72f*r(85)));
       float d=(x-bendX+.004f*wash+.002f*brush)/(1.f+6.f*abs(v-.106f));
       float widthB=(.017f+.064f*ss(0,.42f,v))*(b?.43f:1.f);
       float mask=ss(-.11f,.085f,v)*ss(1.11f,.62f,x);
       c=mix(c,deep,.34f*glow((d-widthB)/.025f)*mask);
       c=mix(c,mix(light,warm,.39f),(.48f+.12f*rough)*glow(d/(widthB+.018f))*mask);
       c=mix(c,warm,.22f*ss(widthB,.0f,abs(d))*mask);
       c=mix(c,light,.27f*glow((d-widthB*.3f)/.004f)*mask);
      }
     } else {
      float tip=.73f+.2f*r(31);
      float u=tip-x;
      float d=y-(.69f+.11f*r(36))-(.045f+.18f*r(45))*u-(r(56)-.55f)*.63f*u*u+.0006f*brush+.002f*wash;
      float shoal=ss(-.004f,.055f,u)*ss(.68f,.13f,u);
      c=mix(c,accent,.31f*glow((surface-horizon)/.081f)*glow((x-.11f)/.39f));
      c=mix(c,light,.23f*glow((y-horizon+.001f*brush)/.002f)*ss(.68f,.02f,x));
      c=mix(c,dark,.40f*glow((d-.009f)/.018f)*shoal);
      float lip=(.068f+.074f*r(90))*max(0.f,u);
      c=mix(c,warm,.51f*ss(-.002f,.003f,d)*ss(lip+.01f,lip*.15f,d)*shoal);
      c=mix(c,trace,.28f*glow((d-.004f)/(.003f+.04f*abs(u)))*shoal);
      c=mix(c,light,.21f*glow(d/.002f)*shoal);
     }
     c+=brush*(hour==2?1.22f:1.75f);
    } else {
     float X=x+.0006f*tooth, Y=y+.0008f*tooth+slant*(x-.5f);
     float pool=glow((x-beam)/.37f)*glow((y-step)/.57f);
     float cast=ss(-.29f,.36f,x+.52f*y-.58f+.047f*wash);
     V wall=mix(warm,deep,.18f);
     if(hour==0) wall=mix(wall,paper,.44f);
     if(hour==1) wall=mix(mix(wall,accent,.28f),paper,.14f);
     if(hour==2) wall=mix(mix(deep,warm,.27f),slate,.33f);
     V ambient=mix(water,hour==0?paper:slate,hour==0?.28f:hour==1?.11f:.48f);
     c=mix(ambient,wall,.46f+.43f*cast+.023f*rough);
     c=mix(c,light,pool*(hour==2?.115f:.29f));
     if(hour==1) {
      float shaft=ss(-.2f,.24f,X+.38f*Y-.57f+.09f*wash);
      c=mix(c,dark,.24f*(1-shaft));
      c=mix(c,light,.16f*shaft*pool);
     }
     c=mix(c,trace,.026f*(1.f+wash));
     float head=lintel-rise*(X-door);
     float side=X-door;
     float aperture=ss(-.002f,.002f,side)*ss(-.002f,.002f,Y-head)*ss(.002f,-.002f,X-jamb);
     float foot=step-.013f;
     float angle=Y-head-min(reveal,X-door)*(.83f+rise);
     float inner=ss(reveal-.002f,reveal+.002f,side);
     V interior=mix(mix(dark,slate,.27f+.32f*(1-Y)),wall,.08f);
     V recess=mix(c,dark,.38f+.25f*sat(side/reveal));
     V underside=mix(c,dark,.63f);
     V opening=mix(underside,mix(recess,interior,inner),ss(-.002f,.002f,angle));

     c=mix(c,opening,aperture*ss(foot+.002f,foot-.003f,Y));
     c=mix(c,light,.11f*glow(side/.019f)*ss(head,head+.1f,Y)*ss(step,step-.018f,Y));
     float glowX=glow((x-beam)/.17f);
     if(Y>foot-.004f){
      float dy=Y-foot;
      float f=dy/stepH;
      float floorN=floorf(max(0.f,f));
      float v=f-floorN;
      V stone=mix(wall,ambient,.30f);
      V tread=mix(stone,light,(hour==2?.11f:.22f)+.15f*pool);
      V riser=mix(stone,dark,.28f+.11f*v);
      V paving=mix(stone,dark,.19f+.09f*(Y-.92f));
      float edge=.21f+.06f*floorN;
      V stairs=mix(tread,riser,ss(edge-.024f,edge+.021f,v));
      stairs=mix(stairs,tread,ss(.94f,1.f,v));
      stairs=mix(stairs,light,(hour==2?.17f:.39f)*glow((v-edge)/.052f)*(.37f+.63f*glowX));
      stairs=mix(stairs,paving,ss(1.92f,2.0f,f));
      c=mix(c,stairs,ss(-.003f,.002f,dy));
      c=mix(c,light,glowX*glow((f-.166f)/.14f)*(hour==2?.24f:.63f));
      float shadowY=Y-foot-(jamb-X)*(.23f+.26f*r(15));
      c=mix(c,dark,(hour==1?.52f:.17f)*ss(-.009f,.009f,shadowY)*ss(.0f,.06f,dy));
     }
     c+=1.2f*tooth;
    }
    row[i]=c+(rough*2.25f);
   }
   if(j){
    for(int b=0;b<2;b++){
     int iy=2*(j-1)+b;
     for(int k=0;k<width;k++){
      int a=k/2;
      float f=(k%2)*.5f;
      V pixel=mix(mix(prev[a],prev[a+1],f),mix(row[a],row[a+1],f),.5f*b);
      unsigned index=k+iy*width;
      float pigment=(rnd(index^seed)+rnd(index^(seed+3751))-1)*(tide?4.9f:6.1f);
      int pos=3*(iy*width+(mirror?width-1-k:k));
      for(int q=0;q<3;q++)image[pos+q]=(unsigned char)clamp(pixel[q]+pigment+.5f,0.f,255.f);
     }
    }
   }
#ifdef __wasm__
   V* tmp=prev;
   prev=row;
   row=tmp;
#else
   swap(prev,row);
#endif
  }
 }
};
#ifndef __wasm__
const string names[]={"low-water","half-tide","high-water","first-light","long-shadow","blue-hour"};
int main(int argc,char**argv){
 if(argc!=4)return 2;
 int shard=atoi(argv[1]),workers=atoi(argv[2]),width=atoi(argv[3]);
 if(width<16||width>8192||width%16||workers<1)return 2;
 for(int i=0;i<512;i++)for(int j=0;j<512;j++)grid[i][j]=rnd(i+j*512)*2-1;
 string line;int idx=0;
 while(getline(cin,line)){
  if(idx++%workers!=shard)continue;
  istringstream input(line);Palette p;int flags;
  string id;input>>id>>p.seed>>flags>>flags>>flags;
  string hex;vector<V> colors;
  while(input>>hex){long v=strtol(hex.c_str(),nullptr,16);colors.push_back(V{float(v>>16),float((v>>8)&255),float(v&255)});}
  p.colors={colors.data(),unsigned(colors.size())};
  if(p.colors.size()<2)return 3;
  vector<unsigned char> pixels(width*(width*5/8)*3);
  for(int mode=0;mode<6;mode++){
   p.paint(mode,width,pixels.data());
   string path=(mode<3?"Tides/":"Courts/")+id+"-"+names[mode]+".jpg";
   jpeg(path,pixels.data(),width,width*5/8,91);
  }
 }
}
#endif
