// Still Hours | palette math, gradient noise and JPEG output.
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
