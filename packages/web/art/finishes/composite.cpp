// PAYOFF review-sheet compositor. See COMPOSITE.md for source revisions and build.
// Consolidates sheet3.cpp, sheet4.cpp, b2sheet.cpp, sheet.cpp and sheets5.cpp.
// The differences in colour, rounding, grouping and filtering are intentional.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <map>
#include <numbers>
#include <stdexcept>
#include <string>
#include <vector>

#include <cairo/cairo.h>
#include <jpeglib.h>
#include <json-c/json.h>
#include <webp/decode.h>

namespace fs = std::filesystem;
using namespace std;
using Byte = unsigned char;
constexpr int W = 1920, H = 1152;
constexpr double pi = numbers::pi;
enum class Mode { Early, Women, Set };

double sat(double t) { return clamp(t, 0., 1.); }
Byte u8(double v) { return clamp(int(round(v)), 0, 255); }
struct RGB {
    double r, g, b;
    RGB operator+(RGB c) const { return {r+c.r, g+c.g, b+c.b}; }
    RGB operator*(double k) const { return {r*k, g*k, b*k}; }
};
RGB mix(RGB a, RGB b, double t) { return a*(1-t) + b*t; }
constexpr RGB ink{20,35,56}, stock{243,235,221}, brass{197,154,80};
struct Sample { RGB rgb; double alpha; };

struct Pixel {
    Byte r=0, g=0, b=0, a=0;
    RGB rgb() const { return {double(r), double(g), double(b)}; }
    static Pixel from(RGB c, Byte a=255) { return {u8(c.r), u8(c.g), u8(c.b), a}; }

    // Later sheets use straight RGBA bytes, rounded after each source-over.
    void put(Pixel p) {
        if (!p.a) return;
        if (p.a==255 || !a) { *this=p; return; }
        double x=p.a, y=a*(1-x/255.), z=x+y;
        *this={u8((p.r*x+r*y)/z), u8((p.g*x+g*y)/z), u8((p.b*x+b*y)/z), u8(z)};
    }
};
static_assert(sizeof(Pixel)==4);
constexpr Pixel white{255,255,255,255};
constexpr Pixel hex(unsigned h) { return {Byte(h>>16), Byte(h>>8), Byte(h), 255}; }

struct Image {
    int w, h;
    vector<Pixel> pixels;
    Image(int w=W, int h=H, Pixel bg={}) : w(w), h(h), pixels(w*h,bg) {}
    explicit Image(const fs::path& path) {
        ifstream f(path, ios::binary);
        vector<Byte> bytes((istreambuf_iterator<char>(f)), {});
        if (!WebPGetInfo(bytes.data(),bytes.size(),&w,&h))
            throw runtime_error("Missing or invalid WebP: "+path.string());
        pixels.resize(w*h);
        if (!WebPDecodeRGBAInto(bytes.data(),bytes.size(),reinterpret_cast<Byte*>(pixels.data()),
                                pixels.size()*4,w*4))
            throw runtime_error("WebP decoding failed: "+path.string());
    }
    Pixel& at(int x,int y) { return pixels[y*w+x]; }
    Pixel get(int x,int y) const {
        return x<0 || y<0 || x>=w || y>=h ? Pixel{} : pixels[y*w+x];
    }
    // art.h Plate::sample. Keep fractions until the opaque destination is written.
    Sample sampleEarly(double x, double y) const {
        int i=floor(x), j=floor(y);
        double u=x-i, v=y-j;
        Sample s{};
        auto add=[&](Pixel p,double f) {
            double a=p.a/255.;
            s.rgb=s.rgb+p.rgb()*(a*f);
            s.alpha+=a*f;
        };
        add(get(i,j),(1-u)*(1-v));   add(get(i+1,j),u*(1-v));
        add(get(i,j+1),(1-u)*v);     add(get(i+1,j+1),u*v);
        if (s.alpha>0) s.rgb=s.rgb*(1./s.alpha);
        return s;
    }
    // img.h I::sample. The later path quantizes the interpolated sample too.
    Pixel sample(double x, double y) const {
        int a=floor(x), b=floor(y);
        x-=a; y-=b;
        double A=0,R=0,G=0,B=0;
        for (int i=0;i<4;i++) {
            Pixel q=get(a+i%2,b+i/2);
            double z=q.a*(i%2?x:1-x)*(i/2?y:1-y);
            A+=z; R+=q.r*z; G+=q.g*z; B+=q.b*z;
        }
        if (!A) return {};
        return {u8(R/A),u8(G/A),u8(B/A),u8(A)};
    }
    void layer(const Image& src, Mode mode, Pixel tint=white) {
        if (w!=src.w || h!=src.h) throw runtime_error("Expected a full sized layer");
        for (int i=0;i<w*h;i++) {
            Pixel p=src.pixels[i];
            if (!p.a) continue;
            Pixel& d=pixels[i];
            if (mode==Mode::Early) {
                double t=p.a/255.;
                d={u8(d.r*(1-t)+t*tint.r*p.r/255.),
                   u8(d.g*(1-t)+t*tint.g*p.g/255.),
                   u8(d.b*(1-t)+t*tint.b*p.b/255.),255};
            } else {
                d.put({u8(p.r*tint.r/255.),u8(p.g*tint.g/255.),u8(p.b*tint.b/255.),p.a});
            }
        }
    }
    void jpeg(const fs::path& path, Mode mode) const {
        FILE* file=fopen(path.c_str(),"wb");
        if (!file) throw runtime_error("Cannot write "+path.string());
        jpeg_compress_struct j{};
        jpeg_error_mgr err{};
        j.err=jpeg_std_error(&err);
        jpeg_create_compress(&j);
        jpeg_stdio_dest(&j,file);
        j.image_width=w; j.image_height=h;
        j.input_components=4; j.in_color_space=JCS_EXT_RGBA;
        jpeg_set_defaults(&j);
        jpeg_set_quality(&j,85,TRUE);
        if (mode==Mode::Early) {
            j.comp_info[0].h_samp_factor=j.comp_info[0].v_samp_factor=1;
            j.optimize_coding=TRUE;
        }
        jpeg_start_compress(&j,TRUE);
        while (j.next_scanline<j.image_height) {
            JSAMPROW row=(JSAMPROW)&pixels[j.next_scanline*w];
            jpeg_write_scanlines(&j,&row,1);
        }
        jpeg_finish_compress(&j);
        jpeg_destroy_compress(&j);
        if (fclose(file)) throw runtime_error("Write failed: "+path.string());
    }
};

using J = json_object*;
J prop(J j, const char* key) { return json_object_object_get(j,key); }
J item(J j, int i) { return json_object_array_get_idx(j,i); }
string str(J j) {
    if (!j) throw runtime_error("Missing manifest field");
    return json_object_get_string(j);
}
string field(J j, const char* name) { return str(prop(j,name)); }
struct Marks {
    int x,y,cx,cy;
    explicit Marks(J j) {
        if (!j) throw runtime_error("Missing placement");
        J chin=prop(j,"chin"), crown=prop(j,"crown");
        x=json_object_get_int(item(chin,0)); y=json_object_get_int(item(chin,1));
        cx=json_object_get_int(item(crown,0)); cy=json_object_get_int(item(crown,1));
    }
    double length() const { return hypot(x-cx,y-cy); }
};
struct Cast {
    string stem, build;
    Pixel skin, cloth, lo={}, hi={};
};
using Pair=array<Cast,2>;

const map<string,Cast> early{
    {"light",  {"flash-radford",   "light",  hex(0xe9bd94),hex(0x6b4c35)}},
    {"heavy",  {"ed-easton",       "heavy",  hex(0xf3d5b9),hex(0x6b4c35)}},
    {"giant",  {"abe-slade",       "giant",  hex(0xd9a274),hex(0x1f3a6b)}},
    {"condor", {"midnight-condor", "light",  hex(0xd9a274),hex(0xc9a227)}},
    {"strong", {"w-strong-u30-01", "strong", hex(0xa56b43),hex(0x1d1d24)}},
    {"lean",   {"w-lean-u30-01",   "lean",   hex(0xe9bd94),hex(0x6b4c35)}}
};
const Cast strong{"w-strong-u30-01","strong",hex(0xad6f49),hex(0x213c64),hex(0x1c1f2a),hex(0xfdb789)};
const Cast lean{"w-lean-u30-01","lean",hex(0xffdab0),hex(0xad342f),hex(0x222730),hex(0xffe9c4)};

// These endpoints precede the per-channel adjustments in laterHead.
Pair proofPair(int row) {
    if (row==3) return {{
        {"w-strong-30s-02","strong",hex(0xe49d69),hex(0x253b5d),hex(0x1f1f2a),hex(0xfed0a1)},
        {"w-lean-30s-01","lean",hex(0xffdaae),hex(0xa12f2b),hex(0x262730),hex(0xffe7bc)}
    }};
    const char* winners[]={"m-giant-any-02","m-heavy-any-mask-02","m-heavy-37p-08"};
    const char* opponents[]={"m-heavy-30s-01","weasel","steady-sam-calder"};
    return {{
        {winners[row],row==0?"giant":"heavy",hex(0xffcb94),hex(0x9e3129),hex(0x21232c),hex(0xffe1af)},
        {opponents[row],row==1?"light":"heavy",hex(0xeba873),hex(0x264268),hex(0x1e242f),hex(0xffc794)}
    }};
}

// First matching segment, in the original order (including the turn back at x=279).
double hairline(double u) {
    static constexpr int points[][2]={
        {0,227},{26,215},{35,143},{59,126},{129,131},{166,123},{203,90},{222,104},
        {245,139},{254,229},{268,225},{279,289},{256,333},{250,380},{250,455},{440,456}
    };
    if (u<=0) return 227;
    for (size_t i=1;i<size(points);i++) {
        auto [x1,y1]=points[i-1];
        auto [x2,y2]=points[i];
        if (u<=x2) return y1+(y2-y1)*(u-x1)/(x2-x1);
    }
    return 456;
}

RGB earlyHead(RGB src,const Cast& c,double u,double v,int chinX,int width,double shade) {
    double z=sat((u/width-.12)/(.98-.12));
    double amount=shade*(.24+.76*(z*z*(3-2*z)));
    double t=sat((.24*src.r+.66*src.g+.10*src.b-29.)/200.);
    RGB skin=c.skin.rgb();
    RGB colored=t<.7 ? mix(ink,skin,pow(t/.7,1.13)) : mix(skin,stock,(t-.7)/.30);
    RGB q=c.stem=="midnight-condor" ? src : colored;
    if (c.stem=="w-lean-u30-01") {
        if (v<hairline(u) && !(u<254 && v>235))
            q=t<.5 ? mix(ink,brass,pow(2*t,.74)) : mix(brass,stock,(t-.5)*2);
        if ((u>301 && v<310) || (u>=256 && v>292))
            q=mix(ink,mix(brass,stock,.4),pow(t,.65));
    }
    if (c.stem=="midnight-condor" && v>365 && abs(u-chinX)<83 && q.b+32>q.r)
        q=mix(q,colored,.92);
    return mix(q,ink,amount*.65);
}

Pixel laterHead(Pixel p,const Cast& c,Mode mode,double u,double v,Marks a,double shade) {
    double t=(p.r*.4+p.g*.5+p.b*.1)/255;
    double f=sat((t-.105)/.79);
    double illum=1.-shade*(.05+.41*sat((u-a.x)/250.+.42)+.31*sat((v-a.y+90)/100.));
    Pixel lo=c.lo, hi=c.hi;
    if (mode==Mode::Set) {
        // Original tests were skin.r < 200 and head index == 1 (Easton).
        // Neither fires in the four proof pairs.
        double warmth=c.skin.r<200 ? .045 : (c.stem=="ed-easton" ? .11 : .105);
        f=min(1.,f+warmth*4*f*(1-f));
        if (c.skin.r>=200) {
            lo.r+=17; lo.g+=3; lo.b-=9; hi.g-=9; hi.b-=19;
        } else {
            lo.r+=14; lo.g+=1; lo.b-=7; hi.b-=11;
        }
        if (p.r>p.b+22 && p.r>p.g+22)
            return {u8(p.r*illum),u8(p.g*illum),u8(p.b*illum),p.a};
    }
    auto ton=[&](double x,double y){ return u8(x+(y-x)*f*illum); };
    return {ton(lo.r,hi.r),ton(lo.g,hi.g),ton(lo.b,hi.b),p.a};
}

void placeHead(Image& dst,const Image& src,J original,J target,const Cast& c,Mode mode) {
    Marks a(original), b(target);
    if (field(target,"light")!="left") throw runtime_error("Only left light in these sheets");
    double scale=b.length()/(mode==Mode::Women ? a.y-a.cy : a.length());
    double theta=json_object_get_double(prop(target,"rotate"))*pi/180;
    double shade=json_object_get_double(prop(target,"shade"));
    double cs=cos(theta), sn=sin(theta);
    // Original half-open loop bounds, in master pixels.
    int l=b.x-326, r=b.x+326, top=b.y-345, bottom=b.y+205;
    if (mode==Mode::Early) {
        l=int(b.x-src.w*scale*1.5); r=int(b.x+src.w*scale*1.5);
        top=int(b.y-2*src.h*scale); bottom=int(b.y+src.h*scale);
    } else if (mode==Mode::Women) {
        l=b.x-282; r=b.x+283; top=b.y-305; bottom=b.y+155;
    }
    for (int j=max(0,top);j<min(H,bottom);j++) {
        for (int i=max(0,l);i<min(W,r);i++) {
            double u=a.x+((i-b.x)*cs+(j-b.y)*sn)/scale;
            double v=a.y+((j-b.y)*cs-(i-b.x)*sn)/scale;
            Pixel& d=dst.at(i,j);
            if (mode==Mode::Early) {
                Sample q=src.sampleEarly(u,v);
                if (!q.alpha) continue;
                RGB rgb=earlyHead(q.rgb,c,u,v,a.x,src.w,shade);
                d=Pixel::from(mix(d.rgb(),rgb,q.alpha));
            } else {
                Pixel p=src.sample(u,v);
                if (p.a) d.put(laterHead(p,c,mode,u,v,a,shade));
            }
        }
    }
}

struct Assets {
    fs::path root;
    J manifest;
    map<string,J> heads, finishes;
    explicit Assets(const fs::path& dir) : root(dir), manifest(json_object_from_file((dir/"manifest.json").c_str())) {
        if (!manifest) throw runtime_error("Cannot read manifest in "+dir.string());
        J h=prop(manifest,"heads"), f=prop(manifest,"finishes");
        for (size_t i=0;i<json_object_array_length(h);i++)
            heads[fs::path(field(item(h,i),"file")).stem().string()]=item(h,i);
        for (size_t i=0;i<json_object_array_length(f);i++)
            finishes[field(item(f,i),"id")]=item(f,i);
    }
    ~Assets() { json_object_put(manifest); }
    Assets(const Assets&)=delete;
    Assets& operator=(const Assets&)=delete;

    Image render(const string& id,const Pair& cast,Mode mode) const {
        J f=finishes.at(id);
        if (prop(f,"same")) f=finishes.at(field(f,"same"));
        auto read=[&](J entry,const char* key) { return Image(root/field(entry,key)); };
        Image base=read(f,"base");
        if (base.w!=W || base.h!=H) throw runtime_error("Wrong master size");
        if (mode!=Mode::Set || id=="tap-1") base.layer(read(f,"react"),mode);
        // Only heads-set grouped figures and ropes on transparent RGBA first.
        Image group(mode==Mode::Set?W:0,mode==Mode::Set?H:0);
        Image& z=mode==Mode::Set ? group : base;
        for (int j=0;j<3;j++) {
            string role=str(item(prop(f,"order"),j));
            J fig=prop(prop(f,"figures"),role.c_str());
            if (role=="ref") { z.layer(read(fig,"ink"),mode); continue; }
            const Cast& c=cast.at(role=="b");
            J build=prop(prop(fig,"builds"),c.build.c_str());
            z.layer(read(build,"ink"),mode);
            z.layer(read(build,"skin"),mode,c.skin);
            z.layer(read(build,"trunks"),mode,c.cloth);
            J h=heads.at(c.stem);
            placeHead(z,read(h,"file"),h,prop(build,"head"),c,mode);
            if (!prop(build,"over")) continue;
            const Cast& tint=cast.at(field(build,"tone")=="b");
            auto cover=[&](Image& dst) {
                dst.layer(read(build,"over"),mode);
                if (prop(build,"overSkin")) dst.layer(read(build,"overSkin"),mode,tint.skin);
                if (prop(build,"overTrunks")) dst.layer(read(build,"overTrunks"),mode,tint.cloth);
            };
            if (mode==Mode::Women) {
                Image overlay;
                cover(overlay);
                z.layer(overlay,mode);
            } else {
                cover(z);
            }
        }
        z.layer(read(f,"ropes"),mode);
        if (mode==Mode::Set) base.layer(group,mode);
        return base;
    }
};

// Original separable Lanczos-3 reduction on an opaque master.
struct Tap { int i; double weight; };
double sinc(double t) {
    if (abs(t)<1e-6) return 1;
    double x=t*pi;
    return sin(x)/x;
}
vector<vector<Tap>> taps(double width,int n) {
    double ratio=width/n, scale=max(1.,ratio);
    vector<vector<Tap>> out(n);
    for (int i=0;i<n;i++) {
        double at=(i+.5)*ratio-.5, total=0;
        for (int j=ceil(at-3*scale);j<=at+3*scale;j++) {
            double d=(j-at)/scale, weight=sinc(d)*sinc(d/3);
            out[i].push_back({clamp(j,0,int(width)-1),weight});
            total+=weight;
        }
        for (auto& t:out[i]) t.weight/=total;
    }
    return out;
}
void lanczos(Image& sheet,const Image& im,int X,int Y,int w,int h) {
    auto xs=taps(im.w,w), ys=taps(im.h,h);
    vector<RGB> mid(im.h*w);
    for (int j=0;j<im.h;j++) for (int i=0;i<w;i++) {
        RGB v{};
        for (auto t:xs[i]) v=v+im.get(t.i,j).rgb()*t.weight;
        mid[i+j*w]=v;
    }
    for (int i=0;i<w;i++) for (int j=0;j<h;j++) {
        RGB v{};
        for (auto t:ys[j]) v=v+mid[i+t.i*w]*t.weight;
        sheet.at(X+i,Y+j)=Pixel::from(v);
    }
}

// img.h I::blit, restricted to full-frame copies.
void blit(Image& sheet,const Image& im,int X,int Y,int w,int h) {
    double sx=im.w*1./w, sy=im.h*1./h;
    int n=clamp(int(ceil(sx)),1,10);
    for (int y=0;y<h;y++) for (int x=0;x<w;x++) {
        double R=0,G=0,B=0,A=0;
        for (int i=0;i<n;i++) for (int j=0;j<n;j++) {
            Pixel q=im.sample((x+(i+.5)/n)*sx-.5,(y+(j+.5)/n)*sy-.5);
            R+=q.r*q.a; G+=q.g*q.a; B+=q.b*q.a; A+=q.a;
        }
        if (A) sheet.at(X+x,Y+y).put({u8(R/A),u8(G/A),u8(B/A),u8(A/(n*n))});
    }
}

void label(Image& sheet,int mid,int base,const string& title) {
    auto surf=cairo_image_surface_create(CAIRO_FORMAT_A8,480,36);
    auto cr=cairo_create(surf);
    cairo_select_font_face(cr,"Helvetica Neue",CAIRO_FONT_SLANT_NORMAL,CAIRO_FONT_WEIGHT_BOLD);
    cairo_set_font_size(cr,16);
    cairo_text_extents_t e;
    cairo_text_extents(cr,title.c_str(),&e);
    cairo_set_source_rgba(cr,1,1,1,1);
    cairo_move_to(cr,round(240.-e.width/2-e.x_bearing),23);
    cairo_show_text(cr,title.c_str());
    cairo_surface_flush(surf);
    auto data=cairo_image_surface_get_data(surf);
    for (int y=0;y<36;y++) for (int x=0;x<480;x++) {
        auto alpha=data[480*y+x];
        if (alpha) sheet.at(mid+x-240,base+y-23).put(Pixel::from(stock,alpha));
    }
    cairo_destroy(cr);
    cairo_surface_destroy(surf);
}

void renderSheet(const Assets& art,const string& name,const fs::path& out) {
    const bool style=name=="style-frames-3.jpg", second=name=="men-2.jpg";
    const bool women=name=="women.jpg", set=name=="heads-set.jpg";
    const Mode mode=set?Mode::Set:women?Mode::Women:Mode::Early;
    const auto shrink=women?blit:lanczos;
    int cols=style?1:women?2:3;
    int rows=style?10:second?3:14;
    Image sheet(set?996:716*cols,set?1316:304*rows+16,
                hex(set?0x142032:women?0x101d2e:0x101c30));
    auto cell=[&](const string& id,const Pair& pair,int row,int col) {
        auto frame=art.render(id,pair,mode);
        int x=716*col, y=304*row+(women?16:12);
        shrink(sheet,frame,x+12,y+84,200,120);
        shrink(sheet,frame,x+224,y,480,288);
    };
    if (style) {
        int row=0;
        auto add=[&](string id,string a,string b) {
            cell(id,{early.at(a),early.at(b)},row++,0);
        };
        add("belt-1","condor","heavy"); add("belt-2","condor","heavy");
        add("tap-1","giant","light");   add("tap-1","light","giant");
        add("tap-1","heavy","giant");   add("tap-1","heavy","light");
        add("tap-1","giant","heavy");   add("tap-1","light","heavy");
        add("tap-1","strong","lean");   add("tap-1","lean","strong");
    } else if (set) {
        for (int row=0;row<4;row++) {
            auto pair=proofPair(row);
            for (string id:{"tap-1","belt-2"}) {
                auto frame=art.render(id,pair,mode);
                int x=id=="tap-1"?12:504, y=12+326*row;
                blit(sheet,frame,x,y,480,288);
                label(sheet,x+240,y+309,id+"   /   "+pair[0].stem);
            }
        }
    } else {
        vector<string> ids;
        if (second) ids={"slam-1","belt-1","belt-2"};
        else for (auto& [id,entry]:art.finishes) ids.push_back(id);
        if (int(ids.size())!=rows) throw runtime_error("Unexpected finish count");
        const char* men[]={"light","giant","heavy"};
        for (int row=0;row<rows;row++) {
            const string& id=ids[row];
            if (women && prop(art.finishes.at(id),"same")) continue;
            for (int col=0;col<cols;col++) {
                Pair pair=women ? (col==0 ? Pair{strong,lean} : Pair{lean,strong})
                                : Pair{early.at(men[col]),early.at(men[(col+1)%3])};
                cell(id,pair,row,col);
            }
        }
        if (women) {
            for (int t:{5,9}) for (int y=0;y<288;y++) for (int x=0;x<1432;x++)
                sheet.at(x,16+t*304+y)=sheet.at(x,16+7*304+y);
        }
    }
    sheet.jpeg(out/name,mode);
    cout << (out/name).string() << endl;
}

int main(int argc,char** argv) try {
    if (argc!=4) {
        cerr << "usage: composite FINISHES_DIR BATCH_2_FINISHES_DIR NEW_OUTPUT_DIR\n";
        return 2;
    }
    Assets current(argv[1]), originalMen(argv[2]);
    fs::path out=argv[3];
    if (field(originalMen.finishes.at("slam-1"),"order")==field(current.finishes.at("slam-1"),"order"))
        throw runtime_error("Use the original men.jpg assets from 12eb838 for argument 2");
    if (!fs::create_directory(out)) throw runtime_error("Use a new output directory");
    for (string name:{"style-frames-3.jpg","men.jpg","men-2.jpg","women.jpg","heads-set.jpg"})
        renderSheet(name=="men.jpg"?originalMen:current,name,out);
} catch (const exception& e) {
    cerr << "composite: " << e.what() << '\n';
    return 1;
}
