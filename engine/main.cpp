// ChessAna core: PGN, rules, Stockfish over UCI, opening book, game database
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Kijanggoreng
#include "chess.hpp"
#include <unistd.h>
#include <csignal>
#include <sys/file.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <fcntl.h>
#include <chrono>
#include <algorithm>
#include <fstream>
#include <iostream>
#include <map>
#include <unordered_map>
#include <unordered_set>
#include <set>
#include <sstream>
using namespace chess;
using std::string; using std::to_string;

static std::map<string,string> O;
static string opt(const string&k,const string&d=""){auto i=O.find(k);return i==O.end()?d:i->second;}
static string q(const string&s){string o="\"";for(unsigned char c:s){if(c=='"'||c=='\\'){o+='\\';o+=c;}else if(c<32)o+=' ';else o+=c;}return o+"\"";}
static string key(const Board&b){std::istringstream s(b.getFen());string a,c,d,e;s>>a>>c>>d>>e;return a+" "+c+" "+d;}
static void join(string&o,const string&x){if(!o.empty())o+=',';o+=x;}

// ---------- opening book (TSV: eco, name, pgn) ----------
static std::unordered_map<string,string> names; static std::unordered_map<string,std::set<string>> book;
static void loadBook(const string&dir){
  for(char f='a';f<='e';f++){
    std::ifstream in(dir+"/"+f+".tsv"); string l;
    while(getline(in,l)){
      auto x=l.find('\t'),y=l.find('\t',x+1); if(x==string::npos||y==string::npos||l.compare(0,3,"eco")==0)continue;
      std::istringstream s(l.substr(y+1)); string t; Board b;
      try{ while(s>>t){ if(t.back()=='.')continue; Move m=uci::parseSan(b,t); book[key(b)].insert(uci::moveToUci(m)); b.makeMove(m);} }catch(std::exception&){continue;}
      names[key(b)]=l.substr(0,x)+" "+l.substr(x+1,y-x-1);
    }
  }
}
static string nameOf(const Board&b){auto i=names.find(key(b));return i==names.end()?"":i->second;}
static bool inBook(const Board&b,const string&u){auto i=book.find(key(b));return i!=book.end()&&i->second.count(u);}

// ---------- position: legal moves, threats ----------
static int worth(PieceType t){
  return t==PieceType::PAWN?1:t==PieceType::KNIGHT||t==PieceType::BISHOP?3:t==PieceType::ROOK?5:t==PieceType::QUEEN?9:0;
}
static bool cheapest(Board&b,Square to,Move&out){
  Movelist l;movegen::legalmoves(l,b);int best=999;
  for(auto m:l){if(m.typeOf()==Move::CASTLING||m.to()!=to)continue;
    int v=b.at(m.from()).type()==PieceType::KING?100:worth(b.at(m.from()).type());if(v<best){best=v;out=m;}}
  return best<999;
}
// material the side to move wins by starting captures on this square
static int see(Board&b,Square to,int d=0){
  Move m(Move::NO_MOVE);if(d>12||b.at(to)==Piece::NONE||!cheapest(b,to,m))return 0;
  int got=worth(b.at(to).type());b.makeMove(m);int r=got-see(b,to,d+1);b.unmakeMove(m);return std::max(0,r);
}
// arrows: "t" = opponent threats, "a" = attacks available right now
static void threatsFor(Board&b,const char*kind,string&o){
  for(int i=0;i<64;i++){Square s(i);Piece p=b.at(s);
    if(p==Piece::NONE||p.color()==b.sideToMove()||p.type()==PieceType::KING)continue;
    Move m(Move::NO_MOVE);if(!cheapest(b,s,m))continue;
    int got=worth(p.type());b.makeMove(m);int gain=got-see(b,s);b.unmakeMove(m);
    if(gain>0)join(o,"["+q(static_cast<string>(m.from()))+","+q(static_cast<string>(s))+","+q(kind)+"]");}
}
static string posJson(Board b){
  Movelist l;movegen::legalmoves(l,b);string legal,th;bool chk=b.inCheck();
  for(auto m:l)join(legal,q(uci::moveToUci(m)));
  threatsFor(b,"a",th);
  if(!chk){b.makeNullMove();threatsFor(b,"t",th);b.unmakeNullMove();}
  else{ // arrows from the checking pieces
    Square k=b.kingSq(b.sideToMove());Color them=~b.sideToMove();
    for(int i=0;i<64;i++){Square s(i);Piece p=b.at(s);if(p==Piece::NONE||p.color()!=them)continue;
      Bitboard a;auto t=p.type();
      if(t==PieceType::PAWN)a=attacks::pawn(them,s);else if(t==PieceType::KNIGHT)a=attacks::knight(s);
      else if(t==PieceType::BISHOP)a=attacks::bishop(s,b.occ());else if(t==PieceType::ROOK)a=attacks::rook(s,b.occ());
      else if(t==PieceType::QUEEN)a=attacks::queen(s,b.occ());else continue;
      if(a&Bitboard::fromSquare(k))join(th,"["+q(static_cast<string>(s))+","+q(static_cast<string>(k))+",\"t\"]");}
  }
  string over=l.empty()?(chk?"mate":"stalemate"):b.isInsufficientMaterial()||b.isHalfMoveDraw()?"draw":"";
  return "{\"fen\":"+q(b.getFen())+",\"legal\":["+legal+"],\"threats\":["+th+"],\"check\":"+(chk?"true":"false")+
    ",\"over\":"+q(over)+",\"opening\":"+q(nameOf(b))+"}";
}
static string moveJson(Board&b,Move m){ // also advances b
  string u=uci::moveToUci(m),san=uci::moveToSan(b,m);bool bk=inBook(b,u);b.makeMove(m);
  return "{\"uci\":"+q(u)+",\"san\":"+q(san)+",\"book\":"+(bk?"true":"false")+"}";
}

// ---------- PGN ----------
struct Game{std::map<string,string>h;string mt;};
static void parseText(const string&text,Game&g){
  int par=0;
  for(size_t i=0;i<text.size();i++){char c=text[i];
    if(c=='['&&!par){auto s=text.find('"',i);auto e=text.find("\"]",i);
      if(e!=string::npos&&s<e){string k=text.substr(i+1,s-i-1);while(!k.empty()&&k.back()==' ')k.pop_back();g.h[k]=text.substr(s+1,e-s-1);i=e+1;continue;}}
    if(c=='{'){auto e=text.find('}',i);if(e==string::npos)break;i=e;g.mt+=' ';}
    else if(c==';'){while(i<text.size()&&text[i]!='\n')i++;g.mt+=' ';}
    else if(c=='(')par++;else if(c==')')par--;else if(!par)g.mt+=c;
  }
}
static std::vector<string> tokens(const string&mt){
  std::vector<string>r;std::istringstream s(mt);
  for(string t;s>>t;){
    if(t=="1-0"||t=="0-1"||t=="1/2-1/2"||t=="*")break;
    auto d=t.find_last_of('.');if(d!=string::npos)t=t.substr(d+1);
    while(!t.empty()&&(t.back()=='!'||t.back()=='?'))t.pop_back();
    if(!t.empty()&&t[0]!='$')r.push_back(t);
  }
  return r;
}
static string readAll(){return string((std::istreambuf_iterator<char>(std::cin)),{});}
static void parse(){
  Game g;parseText(readAll(),g);Board b;
  if(g.h.count("FEN")&&!b.setFen(g.h["FEN"]))throw std::runtime_error("E_FEN");
  string start=b.getFen(),ps=posJson(b),ms,hd;int n=0;
  for(auto&t:tokens(g.mt)){
    if(++n>600)throw std::runtime_error("E_LONG");
    Move m(Move::NO_MOVE);try{m=uci::parseSan(b,t);}catch(std::exception&){throw std::runtime_error("E_MOVE|"+to_string(n)+"|"+t);}
    join(ms,moveJson(b,m));ps+=","+posJson(b);
  }
  for(auto&p:g.h)join(hd,q(p.first)+":"+q(p.second));
  std::cout<<"{\"ok\":true,\"headers\":{"<<hd<<"},\"start\":"<<q(start)<<",\"moves\":["<<ms<<"],\"positions\":["<<ps<<"]}";
}
static bool sane(const Board&b){
  auto kings=[&](Color c){return b.pieces(PieceType::KING,c).count();};
  if(kings(Color::WHITE)!=1||kings(Color::BLACK)!=1)return false;
  if(b.pieces(PieceType::PAWN)&Bitboard(0xFF000000000000FFULL))return false;
  return !b.isAttacked(b.kingSq(~b.sideToMove()),b.sideToMove());
}
static void step(){ // line 1 = FEN, line 2 = uci move (may be empty)
  string fen,mv,mj="null";getline(std::cin,fen);getline(std::cin,mv);Board b;
  if(!b.setFen(fen)||!sane(b))throw std::runtime_error("E_FEN");
  if(!mv.empty()){Movelist l;movegen::legalmoves(l,b);bool ok=false;
    for(auto m:l)if(uci::moveToUci(m)==mv){mj=moveJson(b,m);ok=true;break;}
    if(!ok)throw std::runtime_error("E_INPUT");}
  std::cout<<"{\"ok\":true,\"move\":"<<mj<<",\"pos\":"<<posJson(b)<<"}";
}

// ---------- Stockfish ----------
struct Line{int cp=0,mate=0;bool isMate=false;std::vector<string>pv;
  int val()const{return isMate?(mate>0?100000-100*mate:-100000-100*mate):cp;}};
struct SF{
  FILE*in=nullptr,*out=nullptr; int depth=0; string name="Stockfish",bestmove;
  void send(const string&s){fprintf(out,"%s\n",s.c_str());fflush(out);}
  string read(){char buf[8192];if(!fgets(buf,sizeof buf,in))throw std::runtime_error("E_ENGINE");string s=buf;while(!s.empty()&&(s.back()=='\n'||s.back()=='\r'))s.pop_back();return s;}
  void set(const string&n,const string&v){send("setoption name "+n+" value "+v);}
  void ready(){send("isready");while(read()!="readyok"){}}
  void start(){
    int a[2],b[2]; if(pipe(a)||pipe(b))throw std::runtime_error("E_ENGINE");
    string path=opt("sf","/usr/games/stockfish");
    if(fork()==0){dup2(a[0],0);dup2(b[1],1);close(a[1]);close(b[0]);execl(path.c_str(),path.c_str(),(char*)nullptr);_exit(127);}
    close(a[0]);close(b[1]);out=fdopen(a[1],"w");in=fdopen(b[0],"r");
    send("uci");for(string l;(l=read())!="uciok";)if(l.rfind("id name ",0)==0)name=l.substr(8);
    set("Threads",opt("threads","1"));set("Hash",opt("hash","64"));set("MultiPV",opt("multipv","2"));
    set("Skill Level",opt("skill","20"));
    if(opt("elo","0")!="0"){set("UCI_LimitStrength","true");set("UCI_Elo",opt("elo"));}
    if(!opt("syzygy").empty())set("SyzygyPath",opt("syzygy"));
    ready();
  }
  void stop(){send("quit");fclose(out);fclose(in);wait(nullptr);}
  // scores are reported from WHITE's point of view
  std::vector<Line> eval(const Board&bd){
    Movelist ml;movegen::legalmoves(ml,bd);bool w=bd.sideToMove()==Color::WHITE;bestmove="";depth=0;
    if(ml.empty()){Line L;if(bd.inCheck()){L.isMate=true;L.cp=w?-100000:100000;}return{L};}
    send("position fen "+bd.getFen());send("go "+opt("mode","movetime")+" "+opt("value","300"));
    std::map<int,Line>m;string l;
    for(;(l=read()).rfind("bestmove",0)!=0;){
      std::istringstream s(l);string t;Line L;int mp=1,dp=0;bool ok=false,bound=false;
      while(s>>t){
        if(t=="depth")s>>dp;else if(t=="multipv")s>>mp;
        else if(t=="score"){string k;int v;s>>k>>v;if(!w)v=-v;if(k=="mate"){L.isMate=true;L.mate=v;}else L.cp=v;}
        else if(t=="lowerbound"||t=="upperbound")bound=true;
        else if(t=="pv"){while(s>>t)L.pv.push_back(t);ok=true;}
      }
      if(ok&&!bound){m[mp]=L;depth=std::max(depth,dp);}
    }
    std::istringstream bs(l);string t;bs>>t>>bestmove;
    std::vector<Line>r;for(auto&p:m)r.push_back(p.second);if(r.empty())r.push_back(Line());return r;
  }
};
static int value(const Line&L){return L.isMate&&L.mate==0?L.cp:L.val();}
static string score(const Line&L){
  if(L.isMate&&L.mate==0)return string("\"cp\":")+to_string(L.cp)+",\"mate\":0";
  return "\"cp\":"+to_string(value(L))+",\"mate\":"+(L.isMate?to_string(L.mate):"null");
}
static string linesJson(const Board&bd,const std::vector<Line>&ls){
  string o;
  for(auto&L:ls){ if(L.pv.empty())continue; Board b=bd;string pv,san;int n=0;
    try{for(auto&u:L.pv){if(n++>=10)break;Move m=uci::uciToMove(b,u);Movelist ml;movegen::legalmoves(ml,b);
      if(std::find(ml.begin(),ml.end(),m)==ml.end())break;
      join(pv,q(u));join(san,q(uci::moveToSan(b,m)));b.makeMove(m);}}catch(std::exception&){}
    join(o,"{"+score(L)+",\"pv\":["+pv+"],\"san\":["+san+"]}");}
  return "["+o+"]";
}
static void evaluate(){ // one FEN per line
  std::vector<string>f;for(string l;getline(std::cin,l);)if(!l.empty())f.push_back(l);
  SF sf;sf.start();string o;
  for(auto&fen:f){Board b;if(!b.setFen(fen)||!sane(b))throw std::runtime_error("E_FEN");
    auto ls=sf.eval(b);
    join(o,"{\"fen\":"+q(fen)+","+score(ls[0])+",\"depth\":"+to_string(sf.depth)+",\"bestmove\":"+q(sf.bestmove)+",\"lines\":"+linesJson(b,ls)+"}");}
  std::cout<<"{\"ok\":true,\"engine\":"<<q(sf.name)<<",\"results\":["<<o<<"]}";
  sf.stop();
}

// ---------- game database ----------
// games.cdb : one packed record per game, each move stored in ONE byte (its index in the legal move list)
// index.cdb : records sorted by (position, move), delta + varint packed in blocks, with a block directory
// ids.bin   : one hash per stored game, used to skip duplicates
struct Rec{uint64_t key=0,w=0,d=0,b=0,game=0;uint32_t move=0;};
using K=std::pair<uint64_t,uint32_t>;
static const char MAGIC[4]={'C','A','I','1'};
static const int BLOCK=128;
static void putv(string&o,uint64_t v){while(v>=128){o+=char(v|128);v>>=7;}o+=char(v);}
static void puts_(string&o,const string&s){putv(o,s.size());o+=s;}
static uint64_t getv(std::istream&in){uint64_t v=0;int s=0,c;while((c=in.get())!=EOF&&s<64){v|=uint64_t(c&127)<<s;if(c<128)break;s+=7;}return v;}
static string gets_(std::istream&in){uint64_t n=getv(in);if(n>4096){in.setstate(std::ios::failbit);return "";}string s(n,0);in.read(&s[0],n);return s;}
static void put64(std::ostream&o,uint64_t v){o.write((const char*)&v,8);}
static uint64_t get64(std::istream&i){uint64_t v=0;i.read((char*)&v,8);return v;}

struct Index{
  std::ifstream in;uint64_t dir=0,blocks=0,records=0,cur=0,left=0,prev=0,i=0;
  bool open(const string&path){
    in.open(path,std::ios::binary);if(!in)return false;
    in.seekg(-28,std::ios::end);dir=get64(in);blocks=get64(in);records=get64(in);char m[4];in.read(m,4);
    if(!in||string(m,4)!=string(MAGIC,4))throw std::runtime_error("E_DBBAD");
    return true;
  }
  std::pair<uint64_t,uint64_t> entry(uint64_t n){in.clear();in.seekg(dir+n*16);uint64_t k=get64(in),o=get64(in);return{k,o};}
  void seek(uint64_t block){cur=block;left=records-block*BLOCK>BLOCK?BLOCK:records-block*BLOCK;prev=0;in.clear();if(block<blocks)in.seekg(entry(block).second);else left=0;}
  bool next(Rec&r){
    if(!left){if(cur+1>=blocks)return false;seek(cur+1);}
    r.key=prev+=getv(in);r.move=getv(in);r.w=getv(in);r.d=getv(in);r.b=getv(in);r.game=getv(in);left--;return (bool)in;
  }
};
struct IndexWriter{
  std::ofstream out;std::vector<std::pair<uint64_t,uint64_t>>dir;string buf;uint64_t n=0,prev=0,off=4;
  explicit IndexWriter(const string&path):out(path,std::ios::binary){out.write(MAGIC,4);}
  void block(){out.write(buf.data(),buf.size());off+=buf.size();buf.clear();prev=0;}
  void put(const Rec&r){
    if(n%BLOCK==0){block();dir.push_back({r.key,off});}
    putv(buf,r.key-prev);prev=r.key;putv(buf,r.move);putv(buf,r.w);putv(buf,r.d);putv(buf,r.b);putv(buf,r.game);n++;
  }
  void finish(){
    block();for(auto&e:dir){put64(out,e.first);put64(out,e.second);}
    put64(out,off);put64(out,dir.size());put64(out,n);out.write(MAGIC,4);out.close();
    if(!out)throw std::runtime_error("E_WRITE");
  }
};
static void flushIndex(const string&dir,std::map<K,Rec>&mem){
  if(mem.empty())return;
  Index old;bool have=old.open(dir+"/index.cdb");Rec r;bool has=false;
  if(have){old.seek(0);has=old.next(r);}
  IndexWriter out(dir+"/index.tmp");auto it=mem.begin();
  while(has||it!=mem.end()){
    if(has&&(it==mem.end()||K(r.key,r.move)<it->first)){out.put(r);has=old.next(r);}
    else if(has&&K(r.key,r.move)==it->first){Rec x=it->second;x.w+=r.w;x.d+=r.d;x.b+=r.b;out.put(x);++it;has=old.next(r);}
    else{out.put(it->second);++it;}
  }
  out.finish();
  if(rename((dir+"/index.tmp").c_str(),(dir+"/index.cdb").c_str()))throw std::runtime_error("E_WRITE");
  mem.clear();
}
static uint64_t fnv(const string&s){uint64_t h=1469598103934665603ULL;for(unsigned char c:s){h^=c;h*=1099511628211ULL;}return h;}
static uint64_t fileSize(const string&p){struct stat st;return stat(p.c_str(),&st)?0:st.st_size;}
static uint64_t dbBytes(const string&dir){return fileSize(dir+"/games.cdb")+fileSize(dir+"/index.cdb")+fileSize(dir+"/ids.bin");}
// ultrabullet counts as bullet; "1/86400" (daily) and "-" (correspondence) count as daily
static string speedOf(const string&tc){
  if(tc.empty())return "";if(tc=="-"||tc.find('/')!=string::npos)return "daily";
  auto p=tc.find('+');long s=std::atol(tc.c_str())+(p==string::npos?0:40*std::atol(tc.c_str()+p+1));
  return s<180?"bullet":s<480?"blitz":s<1500?"rapid":"classical";
}
static void import(){
  string dir=opt("db","data/db");mkdir(dir.c_str(),0775);
  int lock=open((dir+"/lock").c_str(),O_CREAT|O_RDWR,0664);flock(lock,LOCK_EX);
  std::ifstream file;if(!opt("file").empty()){file.open(opt("file"));if(!file)throw std::runtime_error("E_INPUT");}
  std::istream&in=opt("file").empty()?std::cin:file;
  { Index check;check.open(dir+"/index.cdb"); } // refuse to touch a damaged database
  std::unordered_set<uint64_t>ids;{std::ifstream i(dir+"/ids.bin",std::ios::binary);uint64_t x;while(i.read((char*)&x,8))ids.insert(x);}
  std::ofstream gf(dir+"/games.cdb",std::ios::binary|std::ios::app);
  uint64_t gpos=fileSize(dir+"/games.cdb");
  std::map<K,Rec>mem;std::vector<uint64_t>fresh;size_t added=0,skipped=0,games=0;
  int maxPly=std::max(1,std::stoi(opt("plies","40"))),minElo=std::stoi(opt("min_elo","0")),maxElo=std::stoi(opt("max_elo","0"));
  size_t limit=std::stoul(opt("limit","0"));uint64_t maxBytes=std::stoull(opt("max_mb","0"))*1048576ULL;
  std::set<string>speeds;{std::istringstream s(opt("speeds"));for(string x;getline(s,x,',');)if(!x.empty())speeds.insert(x);}
  string eco=opt("eco"),progress=opt("progress"),cancel=opt("cancel"),stopped="";
  auto last=std::chrono::steady_clock::now();
  auto report=[&](){
    if(progress.empty())return;
    std::ofstream(progress+".tmp")<<"{\"added\":"<<added<<",\"skipped\":"<<skipped<<",\"read\":"<<games<<"}";
    rename((progress+".tmp").c_str(),progress.c_str());
  };
  auto flush=[&](){gf.flush();if(!gf)throw std::runtime_error("E_WRITE");flushIndex(dir,mem);
    std::ofstream idf(dir+"/ids.bin",std::ios::binary|std::ios::app);for(auto x:fresh)idf.write((const char*)&x,8);fresh.clear();}; // ids last: a crash never leaves a game half stored
  auto one=[&](const string&text){
    Game g;parseText(text,g);auto t=tokens(g.mt);if(t.empty())return;
    games++;
    auto skip=[&](){skipped++;};
    if(g.h.count("Variant")&&g.h["Variant"]!="Standard")return skip();
    int we=std::atoi(g.h["WhiteElo"].c_str()),be=std::atoi(g.h["BlackElo"].c_str());
    if(minElo&&(we<minElo||be<minElo))return skip();
    if(maxElo&&(we>maxElo||be>maxElo))return skip();
    if(!speeds.empty()&&!speeds.count(speedOf(g.h["TimeControl"])))return skip();
    if(!eco.empty()&&g.h["ECO"].compare(0,eco.size(),eco)!=0)return skip();
    if(opt("rated")=="1"&&g.h.count("Event")&&g.h["Event"].find("Casual")!=string::npos)return skip();
    Board b;string fen=g.h.count("FEN")?g.h["FEN"]:"";if(!fen.empty()&&(!b.setFen(fen)||!sane(b)))return skip();
    string res=g.h["Result"],moves;for(auto&x:t)moves+=x+" ";
    uint64_t id=fnv(g.h["White"]+"|"+g.h["Black"]+"|"+g.h["Date"]+"|"+g.h["UTCTime"]+"|"+moves);
    if(ids.count(id)||(res!="1-0"&&res!="0-1"&&res!="1/2-1/2"))return skip();
    std::vector<K>ks;string packed;
    try{for(auto&san:t){
      if(packed.size()>=1000)break;
      Move m=uci::parseSan(b,san);Movelist l;movegen::legalmoves(l,b);
      int at=std::find(l.begin(),l.end(),m)-l.begin();if(at>=(int)l.size())return skip();
      if((int)ks.size()<maxPly)ks.push_back({b.hash(),m.move()});
      packed+=char(at);b.makeMove(m);}}
    catch(std::exception&){return skip();}
    auto cut=[](const string&s){return s.substr(0,60);};
    string rec;rec+=char(res=="1-0"?2:res=="0-1"?0:1);putv(rec,we>0?we:0);putv(rec,be>0?be:0);
    puts_(rec,cut(g.h["White"]));puts_(rec,cut(g.h["Black"]));puts_(rec,cut(g.h["Date"]));puts_(rec,fen.substr(0,100));puts_(rec,packed);
    for(auto&k:ks){auto&r=mem[k];r.key=k.first;r.move=k.second;r.game=gpos;if(res=="1-0")r.w++;else if(res=="0-1")r.b++;else r.d++;}
    gf.write(rec.data(),rec.size());gpos+=rec.size();
    ids.insert(id);fresh.push_back(id);added++;
  };
  string cur,l;bool body=false;size_t lines=0;
  auto finishGame=[&](){
    one(cur);cur.clear();body=false;
    if(limit&&added>=limit)stopped="limit";
    if(mem.size()>400000)flush();
    if(maxBytes&&added%100==0&&dbBytes(dir)+mem.size()*13>=maxBytes)stopped="space";
  };
  while(stopped.empty()&&getline(in,l)){
    if(!l.empty()&&l.back()=='\r')l.pop_back();
    if(!l.empty()&&l[0]=='['&&body)finishGame();
    if(!l.empty()&&l[0]!='['&&l.find_first_not_of(' ')!=string::npos)body=true;
    if(cur.size()<200000)cur+=l+"\n";
    if(++lines%500==0){
      auto now=std::chrono::steady_clock::now();
      if(now-last>std::chrono::milliseconds(500)){
        last=now;report();
        if(!cancel.empty()&&fileSize(cancel))stopped="cancel";
        // size of what is on disk plus a rough size of what is still in memory
        if(maxBytes&&dbBytes(dir)+mem.size()*13>=maxBytes)stopped="space";
      }
    }
  }
  if(stopped.empty())finishGame();
  flush();report();
  std::cout<<"{\"ok\":true,\"added\":"<<added<<",\"skipped\":"<<skipped<<",\"total\":"<<ids.size()<<",\"stopped\":"<<q(stopped)<<"}";
  close(lock);
}
static string gameAt(std::ifstream&gf,uint64_t off){
  gf.clear();gf.seekg(off);int res=gf.get();if(res<0||res>2)return "null";
  uint64_t we=getv(gf),be=getv(gf);string w=gets_(gf),bl=gets_(gf),date=gets_(gf),fen=gets_(gf),packed=gets_(gf);
  if(!gf)return "null";
  Board b;if(!fen.empty()&&!b.setFen(fen))return "null";
  string moves;
  for(unsigned char at:packed){Movelist l;movegen::legalmoves(l,b);if(at>=l.size())return "null";Move m=l[at];
    if(!moves.empty())moves+=' ';moves+=uci::moveToSan(b,m);b.makeMove(m);}
  return "{\"white\":"+q(w)+",\"black\":"+q(bl)+",\"result\":"+q(res==2?"1-0":res==0?"0-1":"1/2-1/2")+",\"date\":"+q(date)+
    ",\"we\":"+q(we?to_string(we):"")+",\"be\":"+q(be?to_string(be):"")+",\"fen\":"+q(fen)+",\"moves\":"+q(moves)+"}";
}
static void explore(){
  string fen;getline(std::cin,fen);Board b;if(!b.setFen(fen)||!sane(b))throw std::runtime_error("E_FEN");
  string dir=opt("db","data/db");std::ifstream gf(dir+"/games.cdb",std::ios::binary);
  std::map<uint32_t,Rec>found;Index ix;
  if(ix.open(dir+"/index.cdb")&&ix.blocks){
    uint64_t h=b.hash(),lo=0,hi=ix.blocks;
    while(lo<hi){uint64_t mid=(lo+hi)/2;if(ix.entry(mid).first<h)lo=mid+1;else hi=mid;}
    ix.seek(lo?lo-1:0);Rec r;while(ix.next(r)&&r.key<=h)if(r.key==h)found[r.move]=r;
  }
  Movelist l;movegen::legalmoves(l,b);
  struct Row{uint64_t n,game;bool has;string j;};std::vector<Row>rows;
  for(auto m:l){auto i=found.find(m.move());string u=uci::moveToUci(m);bool bk=inBook(b,u);if(i==found.end()&&!bk)continue;
    Board x=b;string san=uci::moveToSan(b,m);x.makeMove(m);Rec r=i==found.end()?Rec():i->second;
    rows.push_back({r.w+r.d+r.b,r.game,i!=found.end(),"{\"uci\":"+q(u)+",\"san\":"+q(san)+",\"w\":"+to_string(r.w)+",\"d\":"+to_string(r.d)+",\"b\":"+to_string(r.b)+
      ",\"book\":"+(bk?"true":"false")+",\"opening\":"+q(nameOf(x))});}
  std::stable_sort(rows.begin(),rows.end(),[](const Row&a,const Row&c){return a.n>c.n;});
  string o;uint64_t total=0;int samples=0;
  for(auto&r:rows){join(o,r.j+",\"game\":"+(r.has&&samples++<5?gameAt(gf,r.game):"null")+"}");total+=r.n;}
  std::cout<<"{\"ok\":true,\"total\":"<<total<<",\"games\":"<<fileSize(dir+"/ids.bin")/8<<",\"moves\":["<<o<<"]}";
}
static void stats(){
  string dir=opt("db","data/db");
  std::cout<<"{\"ok\":true,\"games\":"<<fileSize(dir+"/ids.bin")/8<<",\"bytes\":"<<dbBytes(dir)<<"}";
}

int main(int argc,char**argv){
  signal(SIGPIPE,SIG_IGN);
  for(int i=2;i<argc;i++){string a=argv[i];auto e=a.find('=');if(e!=string::npos)O[a.substr(0,e)]=a.substr(e+1);}
  string cmd=argc>1?argv[1]:"";
  // `chessana import games.pgn db=data/db` also works from a terminal
  if(cmd=="import"&&argc>2&&string(argv[2]).find('=')==string::npos)O["file"]=argv[2];
  try{
    if(cmd=="eval")evaluate();
    else if(cmd=="import")import();
    else if(cmd=="stats")stats();
    else{loadBook(opt("book","data/openings"));
      if(cmd=="parse")parse();else if(cmd=="step")step();else if(cmd=="explore")explore();
      else throw std::runtime_error("E_INPUT");}
  }catch(std::exception&e){std::cout<<"{\"ok\":false,\"error\":"<<q(e.what())<<"}";return 1;}
}
