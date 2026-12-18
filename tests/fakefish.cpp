// Tiny stand-in UCI engine for tests only (3-ply alpha-beta, material). Not a chess engine you should trust.
// SPDX-License-Identifier: Apache-2.0
#include "chess.hpp"
#include <iostream>
#include <sstream>
#include <algorithm>
using namespace chess;
int val(const Board&b){int v[6]={100,300,320,500,900,0},s=0;for(int i=0;i<64;i++){Piece p=b.at(Square(i));if(p==Piece::NONE)continue;int t=(int)p.type();int c=(i%8>=2&&i%8<=5&&i/8>=2&&i/8<=5)?8:0;s+=(p.color()==b.sideToMove()?1:-1)*(v[t]+c);}return s;}
int ab(Board&b,int d,int al,int be){Movelist m;movegen::legalmoves(m,b);if(m.empty())return b.inCheck()?-100000:0;
 if(d<=0){int s=val(b);if(s>=be)return s;al=std::max(al,s);for(auto x:m){if(!b.isCapture(x))continue;b.makeMove(x);int r=-ab(b,0,-be,-al);b.unmakeMove(x);if(r>=be)return r;al=std::max(al,r);}return al;}
 for(auto x:m){b.makeMove(x);int r=-ab(b,d-1,-be,-al);b.unmakeMove(x);if(r>=be)return r;al=std::max(al,r);}return al;}
int main(){std::string l;Board b;int mpv=1;while(getline(std::cin,l)){std::istringstream s(l);std::string c;s>>c;
 if(c=="uci")std::cout<<"id name FakeFish (tes)\nuciok\n";else if(c=="isready")std::cout<<"readyok\n";else if(c=="quit")break;
 else if(c=="setoption"){auto p=l.find("MultiPV value ");if(p!=std::string::npos)mpv=std::stoi(l.substr(p+14));}
 else if(c=="position")b.setFen(l.substr(13));
 else if(c=="go"){Movelist m;movegen::legalmoves(m,b);std::vector<std::pair<int,Move>>r;for(auto x:m){b.makeMove(x);r.push_back({-ab(b,2,-200000,200000),x});b.unmakeMove(x);}
  std::stable_sort(r.begin(),r.end(),[](auto&a,auto&c){return a.first>c.first;});
  for(int i=0;i<mpv&&i<(int)r.size();i++){std::cout<<"info depth 3 multipv "<<i+1<<" score ";if(std::abs(r[i].first)>=100000)std::cout<<"mate "<<(r[i].first>0?1:-1);else std::cout<<"cp "<<r[i].first;std::cout<<" pv "<<uci::moveToUci(r[i].second)<<"\n";}
  std::cout<<"bestmove "<<uci::moveToUci(r[0].second)<<"\n";}
 std::cout.flush();}}
