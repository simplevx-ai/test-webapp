// 음력 표 (1900~2100년). 한 해에 값 하나(36진수): 값 = 윤달 월×8192 + 달 길이 비트(그 해 달 순서대로, 1=30일·0=29일, 윤달 포함).
// 만든 방법: 달의 합삭·중기를 천문 계산(Meeus 알고리즘, 한국 표준시)으로 구하고, 한국천문연구원 자료와 맞춰 확인함.
//  - 한국천문연구원 달력자료 2021·2023~2028년 모든 달 초하루 일치
//  - 박한얼 외(2017, 천문학논총 32권) 표 6·7(1900~2050년 한·중 차이 61건, 1900~1911년 역서 날짜)과 표 2(2051~2097년 자정 근처 합삭) 일치
//  - 1900~1911년은 당시 역서(중국 달력과 같은 날짜)를 따름
var LUNAR_DATA = { first: "1900-01-31", firstYear: 1900, enc: "1j2q,1g2,2w5,100a,18r,23f,thy,12i,28p,h8y,1g2,17ad,279,217,za3,23x,12i,ew9,2ax,1dn6,2oi,2lh,10st,1ue,j9,tkd,1ck,2p5,ihe,2vm,14iu,10n,21j,zau,256,1ck,lux,1ft,1cpf,237,10r,13yz,1v1,296,uok,2as,289,hw3,239,1cff,10t,23x,zu2,2pe,2p0,oqx,2mi,1jth,23a,11y,141h,251,1ci,s6d,2w5,2tm,lg6,23f,1cgm,12i,28p,107m,1g2,1et,tor,217,1i97,j1,12j,146h,2p5,2oi,un9,2lh,1wel,21i,ja,167h,1ck,2p5,11g2,2vm,2li,l06,21j,1i9i,28q,1ck,yix,1ft,1ar,tgn,10r,21n,guy,oa,1dn9,2as,289,10ur,239,10t,l0d,23x,1p62,15e,2p1,11e2,2mi,239,tgt,11y,245,gx6,1ci,14th,2w5,2tm,y3a,2hn,122,l3p,295,224y,1g2,279,16bv,217,x7,wnv,12l,295,i1e,2oi,1e05,2lh,219,zot,ja,14l,lnt,2w9,1keq,2vm,2li,13yu,21j,ye,qlx,1cl,2x5,lua,1ar,1cff,10r,21n,ztm,12i,28l,tvt,289,1jtf,239,10t,1419,245,14a,rl1,2p1,2mi,o7p,2hh,1cfi,11y,245,zw2,1ci,2w5,v9m,18q,1h1z,2i3,122,142d,295,1g2,s6d,279,18r,n13,x7" };
if (typeof module !== "undefined") module.exports = LUNAR_DATA;
