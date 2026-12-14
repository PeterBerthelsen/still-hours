// Still Hours • a deterministic set of three landscape studies per palette.
// Compile with C++17 and libjpeg. Read one job per line from render.txt.
#include <cstdio>
#include <cstdint>
#include <cmath>
#include <cstdlib>
#include <vector>
#include <string>
#include <sstream>
#include <fstream>
#include <algorithm>
#include <iostream>
#include <jpeglib.h>
using namespace std;
using V=float __attribute__((ext_vector_type(3)));
float sat(float a){return min(1.f,max(0.f,a));}
template<class T>T mix(T a,T b,float x){return a+(b-a)*x;}
float ss(float a,float b,float x){x=sat((x-a)/(b-a));return x*x*(3-2*x);}
float sq(float x){return x*x;}
V white={255,255,255},black={0,0,0};
float L(V a){return .26f*a.x+.64f*a.y+.1f*a.z;}
uint32_t hash32(uint32_t a){a^=a>>16;a*=0x7feb352d;a^=a>>15;a*=0x846ca68b;a^=a>>16;return a;}
float rnd(uint32_t a){return (hash32(a)>>8)*(1.f/16777216);}
float grid[512][512];
float n(float x,float y){
 int a=floorf(x),b=floorf(y);float u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);
 float* j=grid[b&511],*k=grid[(b+1)&511];int l=a&511,r=(a+1)&511;
 return mix(mix(j[l],j[r],u),mix(k[l],k[r],u),v);
}
float fb(float x,float y,int count,float k=.52f){
 float v=0,f=1;
 for(int i=0;i<count;i++){v+=n(x,y)*f;float t=x*1.71f+y*1.13f+18.1f;y=y*1.71f-x*1.13f+43.2f;x=t;f*=k;}return v;
}
void jpeg(string path,unsigned char* rgb,int w,int h,int quality){
 FILE* file=fopen(path.c_str(),"wb");if(!file){perror(path.c_str());exit(1);}
 jpeg_compress_struct c;jpeg_error_mgr err;c.err=jpeg_std_error(&err);jpeg_create_compress(&c);
 jpeg_stdio_dest(&c,file);c.image_width=w;c.image_height=h;c.input_components=3;c.in_color_space=JCS_RGB;
 jpeg_set_defaults(&c);jpeg_set_quality(&c,quality,TRUE);jpeg_start_compress(&c,TRUE);
 while(c.next_scanline<c.image_height){JSAMPROW row=rgb+c.next_scanline*w*3;jpeg_write_scanlines(&c,&row,1);}
 jpeg_finish_compress(&c);jpeg_destroy_compress(&c);fclose(file);
}
struct Job{
 string id;int seed,night,water,wood;vector<V> p;
 float R(int k){return rnd(seed+31939*k);}
 V more(int i,V fallback){return i<(int)p.size()?p[i]:fallback;}
 void paint(int mode,int w){
 int h=w*5/8;vector<unsigned char> data(w*h*3);
 V sky=p[0],base=p[1],glow=more(2,L(sky)>L(base)?sky:base);
 V ice=mix(glow,white,night?.51f:.61f),shade=mix(base,black,.38f);
 V edge=more(3,mix(glow,sky,.27f)),low=more(4,base),last=more(5,sky);
 float off=R(11)*219,phase=R(91)*6.28f;
 float sunx=.155f+R(9)*.21f,suny=.42f+.18f*R(5),size=.029f+.036f*R(7);
 float line=.79f+.085f*R(88),az=.58f+.11f*R(14),terrace=.76f+.09f*R(3);
 bool flip=R(71)>.5f,drawSun=!night&&(mode==1||R(mode*10+34)>.56f);
 float amp=wood?.128f:.06f+.16f*R(77),span=1.1f+2.4f*R(57),tilt=.08f*(R(51)-.5f);
 int type=(int)(R(21)*4),steps=8+int(R(41)*11);float archW=.124f+R(33)*.154f,wall=.58f+.215f*R(10);
 float roof=.29f+.22f*R(27),slope=.44f+.31f*R(13);
 if(type==0){wall=.65f+.1f*R(10);archW=.30f+.07f*R(9);roof=.23f+.1f*R(27);slope=.18f;}
 if(type==1){wall=.52f+.1f*R(10);archW=.10f+.04f*R(33);roof=.49f+.09f*R(27);slope=.35f;}
 if(type==3){wall=.56f+.12f*R(10);roof=.32f+.19f*R(27);slope=.15f;}
 int layers=5+(int)(2.99f*R(20));
 vector<vector<float>> ridges(w,vector<float>(layers));
 for(int i=0;i<w;i++){
  float x=(i+.5f)/w;
  for(int j=0;j<layers;j++){
   float f=float(j)/(layers-1),q=off+j*19.2f;
   float m=fb(x*span+q,21+j*5.6f,9,.5f);
   float side=(j%2?x:1-x);
   float v=az+.28f*f-amp*(m*.43f+side*side*.84f)+.022f*sinf(5*x+phase+j*4);
   if(type==0)v+=.125f*(.45f-x);
   if(type==1)v+=.12f*(x-.5f);
   if(type==3)v+=.055f*cosf(6.28f*(x-.48f));
   if(water)v=min(line+.025f,v);
   if(wood||R(13)>.72f)v-=(.001f+.007f*f*f)*(rnd(seed+i+665*j)+.4f*n(i*.23f,q));
   ridges[i][j]=v;
  }
 }
 for(int j=0;j<h;j++){
  float y=(j+.5f)/h;
  for(int i=0;i<w;i++){
   float x=(i+.5f)/w;
   float grain=(rnd((i+j*w)^seed)+rnd((i+j*w)^uint32_t(seed+1367))-1);
   float paper=n(i*.38f,j*.38f);
   V top=mix(sky,black,night?.26f:.09f),mid=mix(sky,white,night?.025f:.14f);
   V horizon=mix(glow,white,night?.025f:.28f);
   float py=y+.045f*(1-abs(x-sunx))+.015f*n(x*4+off,y*4);
   V c=mix(top,mid,ss(-.07f,.64f,py));
   c=mix(c,horizon,ss(mode==0?.23f:.12f,.91f,py)*(night?.7f:.96f));
   if(mode==0 || night)c=mix(c,edge,.33f*ss(.4f,.78f,py)*ss(.93f,.79f,py));
   if(drawSun){
    float dx=(x-sunx)*1.6f,dy=y-suny,d=sqrtf(dx*dx+dy*dy);
    c=mix(c,ice,.35f*expf(-d*7));
    float mask=ss(size+.0005f,size-.0005f,d);
    c=mix(c,mix(ice,white,.49f),mask);
   }
   if(night&&y<.65f){
    float a=x*155,b=y*97;int u=int(a),v=int(b);uint32_t key=u+v*503+seed;
    if(rnd(key)<.047f){float dd=sq(a-u-.125f-.75f*rnd(key+22))+sq(b-v-.125f-.75f*rnd(key+78));c=mix(c,white,.66f*expf(-dd*165)*ss(.65f,.25f,y));}
   }
   if(mode==0){
    float s=x*1.6f,bank=.77f+.105f*R(53)-(.12f+.24f*R(58))*powf(abs(x*2-1),1.8f+2.2f*R(13))*(.58f+.73f*R(14))+tilt*(x-.5f);
    if(type==1)bank+=.17f*(x-.46f);
    if(type==2)bank-=.13f*(x-.46f);
    if(y>.21f){
     float veil=fb(s*3+off,y*23+off,4);
     c=mix(c,ice,.15f*ss(.33f,1.47f,veil)*ss(.2f,.62f,y));
    }
    if(y>bank-.28f){
     for(int k=0;k<3;k++){
      float m=7.2f-k*1.8f,u=s*m+off+17.2f*k,v=y*m*1.48f+22.4f*k;
      float f=fb(u,v,7,.52f);
      float field=y-bank-.087f*k+.077f*f+.021f*n(u*2+f,v*2-f);
      if(field<-.036f)continue;
      float lit=ss(.124f,-.014f,field+.035f*fb(u+.13f,v+.35f,5));
      V deep=k==0?mix(base,edge,.47f):k==1?mix(base,low,.5f):mix(shade,last,.20f);
      if(p.size()>6)deep=mix(deep,more(6+k,deep),.42f);
      V cloud=mix(deep,k==0?ice:k==1?mix(glow,ice,.4f):mix(edge,ice,.26f),lit*.86f);
      cloud=mix(cloud,ice,.31f*ss(.024f,0,abs(field))*(1-.5f*abs(x-sunx)));
      c=mix(c,cloud,ss(-.008f,.012f,field)*(.86f+.06f*k));
     }
    }
   }else if(mode==1){
    float yt=y;
    if(water&&y>line){
     float depth=(y-line)/(1-line);
     yt=line-(y-line)*.85f+(n(x*32+off,y*455)*.008f+n(x*115,y*890)*.004f)*(.5f+depth);
     c=mix(horizon,sky,depth*.66f);
    }
    for(int k=0;k<layers;k++){
      float ht=ridges[i][k];if(yt<ht-.001f)continue;
      float f=float(k)/(layers-1);
      V stone=mix(mix(horizon,sky,.29f),shade,.17f+.83f*f);
      stone=mix(stone,more(k+3,mix(sky,base,f)),k+3<(int)p.size()?.45f:.21f);
      float fog=ss(.0f,.13f,yt-ht+.025f*n(x*13+off,yt*27))* (.48f-.31f*f);
      stone=mix(stone,horizon,fog);
      c=mix(c,stone,ss(-.0006f,.0006f,yt-ht));
    }
    if(water&&y>line){
      float depth=(y-line)/(1-line);
      float ripple=n(x*55+off,y*722)+.52f*n(x*184,y*1156);
      c=mix(c,mix(sky,base,.4f),.29f+depth*.26f+ripple*.05f);
      float glint=ss(.51f,1.2f,ripple)*expf(-sq((x-sunx)/(.04f+.10f*depth)));
      c=mix(c,ice,glint*.93f+.34f*ss(.002f,0,y-line));
    }
   }else{
    // Coastal masonry. The arcade recedes toward the horizon.
    float floor=terrace+.025f;
    if(y>terrace-.11f)c=mix(sky,low,.25f+.38f*(y-terrace)+.035f*n(x*36,y*691));
    if(y>terrace-.036f)c=mix(ice,edge,.56f+.14f*y);
    if(y>terrace)c=mix(base,glow,.22f+.55f*ss(terrace,1.14f,y));
    V light=mix(glow,white,.18f),dark=mix(base,black,.25f),side=mix(sky,base,.6f);
    if(y>terrace&&x>wall-(y-terrace)*1.65f)c=mix(dark,sky,.22f);
    if(x>wall && (type!=0||x<wall+archW)){
     float t=(x-wall)/archW;int a=int(t);float u=t-a-.5f;
     float head=roof-(x-wall)*slope;
     float h0=roof-(a+.5f)*archW*slope+archW*(.94f+.11f*a)+.054f;
     float w0=.345f+.026f*(type%3);float inner=sqrtf(max(0.f,sq(w0)-sq(u)));
     bool hole=abs(u)<w0&&y>h0-1.6f*archW*inner;
     if(type==3){hole=abs(u)<.41f&&y>head+.046f;}
     if(y>head){
      float du=u-.122f;
      bool through=abs(du)<w0&&y>h0+.018f-1.6f*archW*sqrtf(max(0.f,sq(w0)-sq(du)));
      if(type==3)through=abs(du)<.41f&&y>head+.065f;
      if(!hole&&y<floor+(x-wall)*.16f){
       c=mix(light,edge,.11f+.22f*(x-wall));
       if(y>terrace-.02f+(x-wall)*.16f)c=mix(base,low,.42f);
       if(y<head+.008f)c=ice;
       if(type==2&&y>head+.032f&&y<head+.046f)c=mix(dark,light,.53f);
       if(y>roof+.44f-(x-wall)*1.23f)c=mix(c,side,.48f);
      }else if(hole&&!through&&y<floor+(x-wall)*.16f)c=mix(dark,side,.21f+.28f*u);
     }
    }
    if(x<=wall&&x>wall-.049f&&y>roof+(wall-x)*.57f&&y<floor)c=mix(dark,sky,.13f);
    float left=.25f+.19f*R(39),run=left/steps;
    float stair=terrace-.038f+(.19f+.08f*R(31))*(x/left-1);
    float step=terrace-.038f+(.19f+.08f*R(31))*(floorf(x/run)/steps-1);
    if(x<left&&y>step){
     c=mix(side,low,.27f+.12f*x);
     if(y<step+.004f)c=ice;
     if(y>stair+.061f)c=mix(light,more(6,base),.28f);
     if(y>terrace+.014f+x*.21f)c=mix(shade,last,.24f);
    }
    if(type==1||type==3){
      float X=.082f+.094f*R(62);
      if(x<X&&y>roof+.089f+x*.35f&&y<stair+.01f)c=mix(edge,light,.44f);
      if(x<X*.64f&&y>roof+.089f+x*.35f&&y<stair+.01f)c=mix(base,more(7,sky),.19f);
    }
    if(y>terrace+.173f-(x-.57f)*.19f)c=mix(more(8,low),base,.33f);
   }
   float tex=grain*(mode==2?10.f:7.4f)+paper*1.8f;
   int z=3*(j*w+(flip?w-1-i:i));
   for(int q=0;q<3;q++)data[z+q]=(unsigned char)max(0.f,min(255.f,c[q]+tex+.5f));
  }
 }
 string folder=mode==0?"Sky":mode==1?"Land":"Form",tag=mode==0?"sky":mode==1?"land":"form";
 jpeg("art/"+folder+"/"+id+"-"+tag+".jpg",data.data(),w,h,91);
 }
};
int main(int argc,char**argv){
 int shard=atoi(argv[1]),count=atoi(argv[2]),w=atoi(argv[3]);
 for(int i=0;i<512;i++)for(int j=0;j<512;j++)grid[i][j]=rnd(i+j*512)*2-1;
 string line;int row=0;while(getline(cin,line)){
 if(row++%count!=shard)continue;
 istringstream input(line);Job b;input>>b.id>>b.seed>>b.night>>b.water>>b.wood;string hex;
 while(input>>hex){auto v=strtol(hex.c_str(),0,16);b.p.push_back(V{float(v>>16),float((v>>8)&255),float(v&255)});}
 for(int m=0;m<3;m++)b.paint(m,w);
 }
}
