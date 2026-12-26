#!/usr/bin/env node
// Spool — offline 2D animation and rendering. No npm packages needed.
function studioEngine(){
// Локальные контуры деталей. Толстая обводка идёт по силуэту, тонкая — по стыкам.
const Ink = (() => {
  const K='#211e28', B='#30313e', D='#283945', T='#437378', L='#76aba3',
    W='#fff2d4', H='#fffce6', M='#dfc19e', S='#a57e6b', R='#ef5944',
    E='#a52f38', P='#ff9770', G='#edaa48', A='#ab623b', Y='#ffdc82', Q='#8ef7dc'
  let c
  const paths = new Map()
  function path(d) {
    if (!paths.has(d)) paths.set(d,new Path2D(d))
    return paths.get(d)
  }
  function paint(p,fill,sw,col) {
    if(fill) { c.fillStyle=fill; c.fill(p) }
    if(sw) { c.lineWidth=sw; c.strokeStyle=col; c.stroke(p) }
  }
  function f(d,fill,sw=0,col=K) { paint(path(d),fill,sw,col) }
  function l(d,sw=2,col=K) { f(d,null,sw,col) }
  function e(x,y,rx,ry,fill,sw=0,col=K,angle=0) {
    const p=new Path2D()
    p.ellipse(x,y,rx,ry,angle,0,Math.PI*2)
    paint(p,fill,sw,col)
  }
  function dot(x,y,r,fill,sw=0,col=K) { e(x,y,r,r,fill,sw,col) }
  function at(x,y,a,sx,sy,draw) {
    c.save()
    c.translate(x,y); c.rotate(a*Math.PI/180); c.scale(sx,sy)
    draw()
    c.restore()
  }
  function gradient(x,y,X,Y,...colors) {
    const g=c.createLinearGradient(x,y,X,Y)
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
    return g
  }
  function screw(x,y,r=4,a=-40) {
    dot(x,y,r,S,1.6); dot(x-.6,y-.7,r*.72,Y)
    at(x,y,a,1,1,()=>l('M-2.6 0L2.6 0',1.5))
  }
  function heart(x,y,s,color,sw=0) {
    at(x,y,0,s,s,()=>f('M0 10C-4 5 -13 1 -12 -5Q-11 -13 -4 -10Q-1 -9 0 -6C4 -14 13 -12 12 -4C12 1 4 7 0 10Z',color,sw))
  }
  function glint(x,y,r,color=H) {
    at(x,y,0,r/10,r/10,()=>f('M0 -12Q1 -2 9 -1Q1 0 0 11Q-1 1 -9 0Q-1 -2 0 -12Z',color))
  }
  function begin(ctx) { c=ctx; c.lineCap='round'; c.lineJoin='round' }
  function antenna() {
    l('M3 8Q-10 -7 -5 -20Q-1 -28 4 -22Q8 -16 1 -15C-14 -14 -18 -44 -13 -54',7)
    l('M3 8Q-10 -7 -5 -20Q-1 -28 4 -22Q8 -16 1 -15C-14 -14 -18 -44 -13 -54',2.3,G)
    f('M-11 5Q-9 -10 -4 -9L4 -10Q10 -8 12 3Z',G,3)
    at(-13,-56,-20,1.05,1.05,()=>{
      heart(0,0,1.26,R,3.6)
      f('M-13 -2Q0 8 15 -7Q14 0 0 13Z',E)
      l('M-11 -6Q-9 -12 -5 -9',3.6,W); dot(8,-8,1.5,P)
    })
  }
  function cap() {
    // Белая гофрированная лента с тенью от обода.
    f('M-116 -42C-132 -66 -114 -84 -97 -84Q-94 -112 -67 -107C-53 -130 -33 -128 -20 -121C-7 -140 18 -139 31 -123Q56 -130 66 -110C92 -114 98 -95 95 -81Q113 -72 100 -51L95 -50C35 -87 -51 -76 -97 -15Z',M,5.5)
    f('M-116 -46C-131 -66 -114 -82 -99 -81Q-98 -58 -92 -58L-96 -82Q-89 -110 -67 -104L-61 -86L-65 -105Q-49 -128 -23 -118L-19 -96L-18 -120Q-6 -136 14 -131Q28 -127 29 -121L21 -96L33 -120Q55 -127 64 -109L52 -90L68 -107Q90 -109 92 -85L78 -71L95 -79Q110 -68 97 -55Q33 -99 -38 -78L-85 -46L-97 -51L-108 -45Z',W)
    f('M-103 -77Q-118 -75 -117 -58L-112 -64L-107 -61ZM-88 -90Q-86 -100 -73 -100L-83 -88ZM-56 -108Q-42 -124 -26 -114Q-38 -115 -53 -99ZM-12 -121Q3 -134 20 -123Q4 -127 -9 -112ZM39 -117L51 -117L34 -105Z',H)
    f('M-111 -34L-122 -66L-106 -48L-111 -64L-97 -57L-103 -75L-86 -53L-88 -74L-74 -65L-84 -89L-67 -70L-68 -80L-58 -77L-54 -90L-44 -84L-50 -106L-32 -84L-25 -100L-22 -88L-12 -95L-8 -84L1 -111L6 -86L20 -99L19 -85L31 -92L26 -82L53 -95L48 -79L66 -90L61 -76L79 -83L73 -70L93 -72L91 -57L88 -55C35 -91 -49 -78 -97 -22Z',M)
    l('M-98 -83Q-98 -69 -89 -59M-67 -106L-57 -83M-20 -121Q-22 -113 -15 -98M30 -123L20 -96M65 -109L54 -95M95 -81L81 -73',2.1)
    l('M-116 -66L-110 -55M-114 -71L-109 -62M-105 -61L-99 -54M-84 -81L-74 -69M-77 -81L-71 -74M-48 -91L-39 -80M-43 -93L-34 -83M11 -101L10 -92M16 -107L14 -99M78 -82L72 -76M83 -83L79 -79',1.35,S)
    f('M-107 -36C-72 -99 15 -113 85 -71L95 -50C35 -87 -51 -76 -97 -15Z',W,4)
    f('M-95 -50Q-53 -94 2 -91Q-57 -83 -90 -40L-94 -30Z',M)
    l('M-84 -52Q-64 -72 -42 -76M-36 -78L-32 -79M55 -81Q67 -77 77 -70',1.7)
  }
  function ear() {
    f('M-110 18L-130 -13L-146 -11L-142 7L-153 21L-142 31L-144 48L-127 51L-122 65L-95 60Z',D,4)
    e(-110,26,38,43,B,4.3,K,-.14)
    e(-104,23,37,42,G,4.5,K,-.12)
    f('M-137 19Q-134 -19 -100 -17Q-86 -16 -80 -6Q-119 -19 -137 19Z',Y)
    f('M-135 40Q-99 77 -71 17L-71 31Q-76 59 -98 62Q-121 65 -135 40Z',A)
    e(-102,23,28,32,'#73473a',2.6,K,-.12)
    e(-99,21,25,28,gradient(-110,-5,-93,42,L,T,D),3,K,-.12)
    l('M-118 6Q-110 -5 -99 -3M-94 -3L-90 -1',2.8,W)
    f('M-124 32Q-116 49 -97 48Q-86 46 -80 37Q-103 52 -124 32Z',D)
    dot(-99,22,13.7,G,3.4)
    dot(-100,20,9.6,Y)
    f('M-100 12L-96 19L-89 21L-96 25L-98 32L-102 25L-109 22L-102 19Z',K)
    l('M-137 8L-132 10M-114 -10L-113 -15M-128 52L-123 46M-92 59L-94 54M-74 42L-79 40M-141 31L-135 30',2.1)
    l('M-120 27L-116 31M-119 33L-113 38M-116 39L-109 43M-89 36L-85 32',1.15,K)
    screw(-128,2,3.6,28); screw(-82,46,3.5)
  }
  function eye(x,y,s,open,look) {
    at(x+look,y,0,s,1,()=>{
      if(open<.16) {
        l('M-17 3Q-2 12 17 0M-14 5L-20 0',5,Q)
      } else {
        at(0,3-open*3,0,1,open,()=>{
          c.shadowColor='#61fbd27a'; c.shadowBlur=7
          f('M-14 2C-15 -12 -10 -24 1 -24C12 -24 15 -15 15 -3Q16 22 2 23Q-13 24 -14 2Z',gradient(0,-24,0,25,H,'#dbfff1',Q))
          c.shadowBlur=0
          f('M-9 -16Q-18 -15 -23 -25Q-22 -14 -12 -10M-13 -10Q-20 -8 -24 -14Q-21 -5 -12 -5Z','#d9fff0')
          e(5,-13,4,5,H); e(-3,14,6,2.4,H)
          l('M-11 2L11 2M-10 7L11 7',1,'#53c8b94a')
        })
      }
    })
  }
  function mouth() { l('M-12 -1Q-7 9 0 0Q7 8 12 -2',3.6,'#c0f9da') }
  function smile() { f('M-8 1Q-4 2 0 -1Q4 2 8 0Q6 10 1 11Q-6 11 -8 1Z',P,1.7,'#d6f8d5') }
  function blush() {
    e(0,0,13,6.6,'#e96156b3')
    l('M-8 3L-5 -3M-2 3L1 -3M4 3L7 -3',2.2,P)
  }
  function face(v) {
    const blink=v[5]??1, look=v[6]||0
    eye(-7,21,1.06,blink,look)
    eye(76,17,-.87,blink,look*.84)
    at(36,45,-5,1,1,()=>{
      mouth()
      if(v[7]>.15) at(0,2,0,1,v[7],smile)
    })
    for(const [x,y,s] of [[-31,47,1],[91,39,.74]]) at(x+look*.35,y,-8,s,s,blush)
  }
  function head() { shell();visor();fringe();cap();speaker() }
  function shell() {
    // Неровная кромка эмали, тень и пряди стальной «стрижки».
    f('M-102 -32Q-119 -1 -121 40Q-122 74 -142 82L-128 83L-137 95Q-109 107 -76 97L-79 106Q-43 104 -21 78L93 82Q119 80 128 68L118 68Q131 47 115 9L96 -38Z',D,5.5)
    f('M-117 58Q-126 83 -136 88Q-115 90 -101 76L-107 90L-95 85L-97 94Q-79 90 -68 74Z',T)
    l('M-122 88L-113 82M-118 93L-99 80M-94 88L-81 77M-129 90L-124 91',1.7)
    f('M-118 5C-126 -57 -71 -96 0 -95C80 -99 116 -62 122 -5Q137 61 98 85Q75 103 11 102C-71 103 -113 82 -118 5Z',gradient(22,-85,-5,110,'#70b0a7',T,D),6.2)
  }
  function visor() {
    f('M-83 -37C-51 -79 48 -101 95 -50Q121 -25 123 23Q124 76 86 90Q56 104 1 99Q-52 97 -74 71Q-105 47 -83 -37Z',W,4.5)
    f('M-77 29Q-78 61 -31 76Q46 112 105 70L112 67Q84 105 5 98Q-51 98 -78 65Z',M)
    f('M-82 40Q-56 88 -19 91L-42 90L-59 85L-74 69ZM100 -43L111 -18L108 -14L96 -26Z',S)
    f('M10 -43C61 -49 103 -41 114 1C123 44 108 74 80 81Q23 96 -26 79C-57 68 -71 50 -69 14Q-67 -34 10 -43Z',M,3.5)
    f('M4 -37C58 -47 100 -35 109 4C117 43 105 66 77 75Q25 88 -23 73C-50 65 -64 43 -62 15Q-58 -27 4 -37Z',gradient(12,-35,22,82,'#15151f','#1c242e','#28414b'),4.5)
    f('M-52 7Q-44 -18 -18 -22L44 -36L75 -30Q45 -22 21 -4L-4 15Q-23 32 -51 32Z','#40545e')
    f('M4 -26L14 -30L-42 28L-48 27ZM22 -30L29 -30L-10 10Z','#7896975c')
    f('M102 16Q109 67 66 72L48 75Q86 65 95 44L98 45Z','#487475')
    l('M-14 69Q7 77 27 76M31 76L35 76M101 3L98 -5M-39 56L-33 62',1.7,'#70999b')
    l('M-30 89L-23 83M-24 91L-18 85M-19 93L-13 87M-13 94L-10 89M72 88L75 84M77 88L81 84M86 85L90 81',1.25,S)
    screw(108,61,3.1,-60); screw(-49,76,3.2,24)
    glint(95,-9,5,'#fffcda');dot(88,-15,1.65,W)
  }
  function fringe() {
    f('M-117 11Q-135 -44 -89 -79Q-41 -113 31 -94Q77 -92 107 -45L114 -25Q101 -24 84 -39L88 -28Q75 -29 62 -41Q28 -16 -9 -14L1 -25Q-16 -14 -41 -10L-48 13L-55 7Q-54 36 -70 55Q-82 71 -93 68L-89 54L-107 64L-103 40Z',gradient(-34,-73,-12,22,L,T,D),5.2)
    f('M-92 -52Q-57 -93 8 -87Q-36 -79 -52 -40L-63 -42L-65 -34L-78 -37L-89 -27Z','#518d8b')
    f('M-77 -56Q-30 -91 23 -78C-8 -79 -23 -66 -45 -51L-49 -57L-68 -44L-69 -54ZM-25 -52Q-9 -79 38 -74Q62 -71 83 -54L59 -61L45 -64L39 -58L35 -62L18 -55L23 -63L10 -56L13 -61L-2 -55L1 -62Z','#92c9b5')
    f('M-69 -17Q-50 -26 -22 -28L-33 -20L-53 -13L-55 4L-59 1L-63 27Q-64 35 -72 43Z',D)
    f('M-99 -35Q-76 -65 -52 -63L-74 -50L-71 -46L-86 -28ZM1 -71L11 -73L4 -67L-8 -65ZM19 -72L24 -72L20 -68L13 -67ZM49 -63L61 -62L66 -57Z','#d5edd0')
    l('M-73 -19Q-28 -23 -10 -47M-60 -9L-65 8M-28 -26L-17 -33M0 -26Q22 -35 30 -48M63 -41L73 -58M85 -38L80 -47M-82 48L-75 34',2.2)
    l('M-46 -14L-39 -21M-43 -13L-33 -21M3 -20L14 -29M9 -20L23 -31M20 -23L27 -29M-73 49L-64 39M-74 55L-67 49M-75 -32L-62 -46M-68 -33L-62 -40M82 -50L97 -44M91 -51L96 -49',1.35)
  }
  function speaker() {
    ear()
    // Узел под наушником.
    at(-107,61,11,.85,.85,()=>{
      f('M1 2L-23 -6L-27 -2L-28 15L-23 21L0 9Q14 23 24 20Q29 9 23 -7Q7 -4 1 2Z',R,4.6)
      f('M-24 8L-18 11L-4 6L-22 18L-26 16ZM8 8L19 9L24 6L23 17Z',E)
      l('M-4 5L-14 2M7 4L14 2',2)
      dot(0,5,7.4,G,3.8);dot(-1,3,3.1,Y)
    })
  }
  function earLeft() { at(104,-23,0,1,1,speaker) }
  function earRight() { at(-104,-23,0,-1,1,ear) }
  function body() {
    f('M-21 -60L-17 -98L17 -98L21 -59Z',B,4)
    l('M-16 -72L16 -74M-17 -82L16 -84',3,T)
    f('M-35 -71Q-4 -89 35 -72Q52 -65 44 -46L31 -12L36 5L-41 5L-33 -15Q-52 -48 -49 -59Z',gradient(-46,-57,45,-25,D,T,D),5)
    f('M-36 -68L-49 -60L-43 -43L-40 -46L-35 -40L-31 -53L-25 -58Z',B)
    f('M-23 -72Q-23 -48 -15 -38L-26 -28Q-31 -25 -25 -17L-21 -8L28 -9L39 -32Q35 -42 37 -66L27 -72L26 -33Q5 -26 -6 -33Q-10 -55 -12 -71Z',W,3.5)
    f('M-22 -32L-18 -34L-15 -26L6 -18L26 -17L-19 -13Z',M)
    f('M-23 -81Q-18 -68 3 -69Q20 -71 26 -78L43 -71Q30 -50 17 -49L5 -62Q-1 -43 -18 -50L-34 -67Z',W,4)
    f('M-33 -70L-14 -61L-3 -64L2 -66Q29 -63 42 -74L31 -62L22 -63L12 -58L6 -64L-13 -55Z',M)
    f('M3 -56L-5 -35L5 -40L12 -33L14 -55Z',R,2.8)
    f('M4 -57Q-12 -69 -21 -63Q-24 -54 -18 -43Q-10 -42 4 -51Q17 -42 28 -44Q32 -53 28 -66Q19 -66 4 -57Z',R,3.5)
    f('M-19 -54Q-17 -48 -3 -55L-18 -46ZM11 -55Q25 -49 28 -56L26 -47Z',E)
    l('M-16 -61L-8 -58M18 -60L24 -62',2.5,P)
    dot(6,-54,9.4,G,3);dot(6,-55,5.5,Y)
    glint(4,-57,4.8,H)
    f('M-36 -18Q1 -11 32 -20L35 -6Q8 3 -37 -2Z',W,4)
    f('M-34 -13Q-7 -5 31 -14L32 -8Q-6 1 -34 -4Z',M)
    l('M-25 -27L-24 -22M-20 -26L-19 -23M-36 -43L-30 -31M36 -26L40 -40',1.5)
  }
  function skirt(v,map) {
    const f=(d,fill,sw=0,col=K)=>{
      const p=map?new Path2D(d.replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,x,y)=>map(+x,+y).join(' '))):path(d)
      paint(p,fill,sw,col)
    }
    const l=(d,sw=2,col=K)=>f(d,null,sw,col)
    f('M-58 13Q-75 29 -76 44Q-74 54 -61 55Q-56 66 -41 61Q-34 70 -22 65Q-7 75 3 67Q19 74 26 64Q42 68 48 58Q64 62 65 50Q75 47 72 38Q57 16 44 12Z',W,4.7)
    f('M-71 47L-61 47L-62 53L-54 47L-42 59L-36 50L-29 58L-24 64L-19 53L-5 67L2 57L9 64L25 59L35 54L44 55L61 48L70 37L64 30L-56 24Z',M)
    l('M-60 55L-57 49M-41 61L-39 55M-22 65L-21 61M3 67L3 61M26 65L24 58M48 58L43 51M65 50L58 46',1.9)
    f('M-35 -5Q-48 -5 -67 18Q-74 28 -84 35L-72 36L-79 44Q-59 55 -45 48Q-25 62 -8 55Q20 63 39 50Q55 53 65 44L76 36L66 31L69 27Q46 1 30 -6Z',gradient(0,-2,-4,56,T,D,B),5.5)
    f('M-40 2L-67 27L-53 24L-64 33L-59 33L-48 31L-50 37L-33 4L-25 -2ZM-24 8L-37 40L-32 36L-32 45L-21 18L-24 34L-13 31L-9 11ZM31 4L50 24L50 13L57 26L62 25L60 31L64 32L53 40Z',T)
    f('M-62 16L-49 7L-59 21ZM-48 15L-40 10L-49 20ZM-39 23L-34 13L-35 20Z',L)
    f('M-68 43L-51 44L-40 24L-45 48L-56 51ZM-29 51L-25 39L-17 53L-14 49L-7 57Z',K)
    l('M-56 37L-51 31M-53 38L-47 30M-38 44L-34 38M-33 47L-29 40M-29 48L-26 43M57 35L60 39M61 33L65 36',1.5)
    f('M-25 -2Q-24 12 -33 25L-42 34Q-43 43 -32 43Q-28 52 -17 48Q-11 58 -1 53Q9 60 19 51Q26 56 35 47Q47 51 48 42Q60 42 57 33Q40 16 32 -7Q7 0 -25 -2Z',W,4.1)
    f('M-21 2L-6 5L-17 8L-19 22L-14 21L-30 41L-23 41L-28 44L-20 47L-27 46L-33 40L-39 39L-38 35L-31 32ZM32 -2L24 3L36 23L32 20L43 38L48 35L41 45L47 39L53 37L54 34Z',M)
    f('M-15 29L-3 6L13 5L22 4L32 25Q13 38 -15 29Z',H)
    l('M-25 34Q0 48 44 33M-18 12L-22 25M30 8L36 21M-15 43L-12 46M-5 46L-2 48M8 48L11 48M20 46L22 45M32 42L35 40',1.5,S)
    at(...(map?map(10,20):[10,20]),-6,.62,.62,()=>{heart(0,0,1.1,R,4);l('M-8 -6L-5 -7',2,H)})
    l('M-8 21L-3 22M23 18L28 14M-2 10L-6 7M21 10L22 6',1.6,A)
  }
  function bow(v) {
    const swing=v[5]||0
    at(-2,1,swing,1,1,ribbonL)
    at(-5,1,swing*.7+8,1,1,ribbonR)
    knot()
  }
  function ribbonL() {
      f('M4 -5Q-27 3 -43 29Q-56 52 -81 46L-71 37L-82 27Q-57 33 -48 15Q-25 -13 -1 -13Z',R,4.4)
      f('M-11 -4Q-38 6 -53 35L-48 31L-49 36Q-62 46 -73 44Q-57 52 -41 31L-20 10Z',E)
      l('M-72 33L-64 34M-55 31L-49 26',2.2,P)
  }
  function ribbonR() {
      f('M1 -7Q-54 -22 -86 1L-77 7L-84 20Q-50 -2 -13 4Z',E,4.1)
      f('M-2 -8L-14 -10Q-62 -17 -79 0L-69 4L-73 9Q-51 -2 -25 -2Z',R)
      l('M-66 0Q-57 -5 -45 -5M-40 -5L-36 -5',2.4,P)
  }
  function knot() {
    f('M0 1Q-14 -34 -44 -41Q-59 -35 -56 -9Q-54 3 -42 4L-7 8Q-49 7 -46 20Q-45 30 -34 35Q-10 31 3 10Z',R,4.5)
    f('M-53 -20Q-42 -6 -31 -8L-36 -15L-4 3L-43 1ZM-43 23L-31 23L-11 13Q-16 25 -36 31Z',E)
    l('M-47 -28Q-46 -40 -35 -31M-30 -28L-27 -25M-38 16L-28 13',3,P)
    l('M-13 0L-34 -10M-20 -8L-27 -15M-9 11L-22 17',2.5)
    f('M-11 -5Q-3 -13 6 -6L8 10Q1 16 -10 12Q-14 8 -11 -5Z',R,3.5)
  }
  // Каждое звено рисуется вдоль местной оси Y.
  function legTop(far) {
    f('M-13 -2L12 -2L10 56L-8 56Z',far?B:T,4.5)
    f('M-11 10L12 11L11 28L-10 25Z',D)
    f('M-10 30L11 32L10 41L-9 39Z',far?S:M,2)
    l('M5 12L5 24M4 44L4 49',2.7,far?T:L)
  }
  function legBase(far) {
    f('M-6 -1L7 -1L10 56L-9 55Z',D,4)
    f('M-14 14Q-4 19 14 14L13 25L10 42L-9 43L-15 24Z',far?S:W,4)
    f('M-12 19L-5 20L-3 41L-9 41Z',far?A:M)
    f('M-13 23Q-3 28 13 24L12 31Q1 35 -12 30Z',far?E:R,2.2)
    l('M-8 37L-3 39M0 38L5 37',1.5)
    dot(0,0,13.7,D,4)
    dot(far?2:-2,0,10,far?A:G,2.5)
    dot(far?2:-2,0,5.5,far?S:Y,1.8)
    l('M-5 3L1 -3',2.2)
  }
  function boot(far) {
    f('M-16 -8Q-12 -17 11 -14L17 -2Q24 -6 35 1Q44 7 43 17Q40 22 26 22L5 22L-1 19L-4 22L-19 22L-20 12Z',K,4)
    f('M-15 -1L-6 -7L13 -6L19 0Q39 -4 40 14Q28 18 8 14L-15 12Z',far?D:T,2.2)
    f('M-14 1L-9 8L-7 4L3 10L12 9L20 14L-15 11ZM10 -4L18 0L11 4L10 12L4 7Z',far?K:D)
    f('M-18 -17L11 -18L14 -6L-17 -4Z',far?D:T,3.5)
    f('M-16 -13L-5 -15L0 -7L-15 -6Z',far?B:D)
    f('M-13 -9Q-1 -6 14 -11L13 -5Q-1 0 -15 -4Z',far?A:G,2.2)
    dot(-6,-6,5.4,far?A:Y,2.5);dot(-7,-7,2,far?G:H)
    l('M-15 15L-5 16M10 18L25 19M30 18L37 17',1.6,far?D:T)
    f('M16 5Q27 -2 34 5L27 5L24 8L20 6L16 10Z',far?T:L)
    l('M24 3L29 3M33 6L34 7',2,far?L:W)
    l('M0 0L5 4M-3 2L2 6M-5 4L-1 7',1.4)
  }
  // Носок анфас нарисован отдельно. Ось вращения обеих версий проходит через лодыжку.
  function frontBoot(far) {
    at(0,0,0,far?-1:1,1,()=>{
      f('M-15 -6L14 -7L17 0Q23 5 22 17Q20 22 10 22L-12 22Q-23 22 -23 15Q-24 4 -16 0Z',K,4)
      f('M-16 -6Q-2 -10 14 -7L16 1Q6 3 3 8L-10 7Q-12 2 -17 3Z',far?D:T,2)
      f('M-21 13Q-20 2 -10 1Q16 -3 20 11Q21 16 17 16Q-3 20 -20 16Z',gradient(0,0,0,18,far?T:L,far?D:T,D),2.5)
      f('M-15 6Q-7 1 5 4L-3 6L-5 9L-9 7L-14 10Z',far?L:'#a6dacc')
      f('M-16 -17Q0 -14 15 -18L16 -7Q8 -2 -17 -6Z',far?D:T,3.7)
      f('M-14 -12Q1 -8 14 -13L15 -7Q0 -3 -16 -7Z',far?A:G,2.2)
      dot(-11,-8,5.2,far?A:Y,2.5);dot(-12,-9,2,far?G:H)
      l('M-14 19L-4 20M3 20L11 19',1.6,T)
      l('M-9 5L-5 4M-1 4L0 4',1.7,far?L:W)
      l('M-2 -4L2 -1M3 -5L7 -2M13 8L16 12',1.5)
    })
  }
  function armTop(far) {
    f('M-9 0L9 0L8 43L-7 43Z',far?B:T,3.6)
    l('M-7 35L6 36',2)
    f('M-17 20L-19 30L-14 30L-12 36L-6 33L-1 37L4 33L11 36L13 30L19 28L14 16Z',far?M:W,3.5)
    f('M-16 22L13 22L16 27L10 28L10 32L4 29L1 33L-6 29L-11 32Z',M)
    f('M-19 23Q-28 16 -23 4Q-24 -11 -12 -17Q-5 -24 6 -20Q22 -18 23 -3Q30 9 20 20Q16 29 0 27Q-12 28 -19 23Z',gradient(-21,8,25,-9,far?D:T,far?B:D,K),4.5)
    f('M-20 14L-11 19L-12 12L-7 21L1 22L14 18L10 23L2 26L-8 25L-18 21Z',D)
    f('M-20 3L-17 -5L-19 -5Q-14 -17 -1 -17L-6 -13L4 -15L-8 -6L-12 -7L-13 -2L-16 -2Z',far?T:L)
    l('M-15 -7L-12 -10M-16 -1L-18 4',2.1,far?L:H)
    l('M-17 16L-17 22M-11 19L-10 25M-1 20L1 25M12 -9Q15 -6 14 -2M15 25L19 13',2)
    l('M-9 9L-7 15M-5 11L-4 16M0 13L1 16M9 14L11 10',1.4)
  }
  function armBase(far) {
    f('M-9 3L8 2L13 37L-11 37Z',far?D:T,4)
    f('M-6 5L-4 29L-1 29L1 6Z',far?T:L)
    l('M-8 14L8 13M-9 22L9 21',2.7)
    dot(0,0,11.1,D,3.8)
    dot(-1,0,7.2,far?A:G,2.5);dot(-2,-1,3,Y)
    f('M-14 26Q0 31 13 26L16 37L-16 38Z',far?M:W,3.6)
    l('M-11 32L-6 33M-3 33L3 33',1.9,S)
  }
  function glove(far) {
    f('M-12 -10C-17 -4 -19 8 -16 13Q-15 20 -8 20Q-2 26 5 20Q15 20 16 11Q23 11 23 4Q24 -3 14 -9L9 -14Z',far?M:W,4.6)
    f('M-14 1L-10 12L-6 13L-6 7Q2 16 10 11L14 7L19 7L13 17L4 19L-4 21L-13 17Z',far?S:M)
    f('M0 -5L11 -5L13 0L10 1L9 7L3 1L-7 1L-7 -2Z',far?W:H)
    l('M-8 20Q-11 15 -9 10M4 20Q0 17 2 12M17 11Q14 10 14 6M12 -2Q6 -1 8 6Q10 10 16 9',2.5)
    f('M-14 -17Q1 -11 14 -17L16 -9Q4 -3 -15 -9Z',far?A:G,3.5)
    dot(-6,-11,2.1,Y)
  }
  function fingers() {
    f('M-17 -1Q-21 -5 -23 -20C-25 -28 -17 -30 -14 -23L-10 -15L-12 -29C-11 -37 -3 -36 -2 -29L0 -17L2 -32C4 -38 12 -35 11 -27L10 -15L15 -24C19 -30 26 -26 23 -18L18 -3L15 5L-11 9Z',W,4.1)
    f('M-19 -8L-15 -8L-11 3L-5 2L-1 -8L4 1L11 -3L14 -11L17 -5L12 5L-10 7Z',M)
    l('M-19 -21L-18 -18M-7 -28L-6 -25M6 -29L6 -25M20 -21L19 -18',2.1,H)
  }
  function palm() {
    f('M-17 -24Q-5 -28 14 -24L16 -19L20 -24C26 -29 33 -24 27 -15L18 -4Q6 7 -9 2C-17 0 -19 -12 -17 -24Z',W)
    f('M-16 -20Q-11 -7 0 -5Q15 -2 26 -19Q21 -5 9 0L-10 2Z',M)
    l('M-17 -25Q-21 -5 -8 1L6 3Q19 -2 27 -15C33 -25 26 -29 20 -24L14 -18Q8 -17 8 -11',4.2)
    l('M-11 -15Q-5 -19 2 -16M-9 -11L-7 -9',2.1,S)
    f('M-12 -3Q2 2 14 -4L15 5Q3 10 -14 5Z',G,3.8)
    dot(-7,2,2.3,Y)
  }
  function duster() {
    f('M-5 36L-5 -69L5 -70L5 36Z',A,4)
    l('M1 -63L1 -9M0 14L0 36',2.4,Y)
    dot(0,37,7.5,G,3);dot(-1,35,3,Y)
    f('M-9 -62Q-27 -75 -31 -96L-24 -93Q-44 -125 -27 -143L-22 -138Q-21 -160 -8 -159L-6 -151Q6 -173 18 -167L16 -156Q38 -166 32 -144L29 -139L40 -144Q44 -122 26 -111L34 -113Q26 -85 10 -62Z',M,4.8)
    f('M-10 -74L-25 -92L-16 -88Q-32 -109 -30 -128L-20 -118L-26 -141L-15 -130Q-21 -148 -10 -155L-8 -141Q3 -162 13 -164L10 -148Q31 -165 30 -149Q29 -135 21 -129L38 -140Q39 -128 19 -107L29 -109L21 -95L14 -91L15 -85L7 -75Z',W)
    f('M-12 -134L-11 -145L-5 -136L4 -155L6 -143L13 -148L9 -135L24 -146L17 -132L21 -130L10 -125L10 -120L4 -121L0 -111L-6 -117L-10 -113L-13 -119L-16 -116L-18 -131Z',H)
    f('M-13 -71L-15 -83L-12 -83L-16 -104L-10 -100L-8 -106L-2 -87L3 -100L7 -98L14 -114L9 -89L18 -95L10 -78L3 -69Z',M)
    l('M-27 -143Q-29 -132 -20 -121M-6 -151L-5 -144M16 -156L10 -143M30 -139L22 -128M-21 -111L-17 -102M29 -114L21 -106M-3 -100L-1 -85M5 -80L11 -94',2.3)
    l('M-15 -145L-12 -138M-12 -148L-10 -144M-22 -123L-18 -116M-21 -126L-16 -120M26 -126L21 -121M24 -128L21 -125M-8 -92L-7 -88M13 -102L17 -111M18 -104L21 -110M15 -128L21 -137',1.55,S)
    f('M-16 -74Q1 -70 17 -75L11 -55L-12 -55Z',R,3.9)
    f('M-11 -67L-3 -65L-7 -63L-1 -56L-10 -58Z',E)
    f('M-12 -58L11 -60L9 -50L-9 -49Z',G,3.3)
    l('M3 -68L10 -69M-3 -54L4 -55',2.6,H)
    screw(-4,-65,3,33)
  }
  return {begin,head,palm,fingers,fist:()=>glove(false),shell,visor,fringe,cap,earLeft,earRight,
    sideL:()=>boot(false),sideR:()=>boot(true),frontL:()=>frontBoot(false),frontR:()=>frontBoot(true),face,eye,mouth,smile,blush,knot,ribbonL,ribbonR,antenna,body,skirt,bow,legTop,legBase,boot,armTop,armBase,glove,duster}
})()

const rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), mod=(x,n)=>(x%n+n)%n
const round=x=>Math.round(x*1000)/1000
const atRest=(x=0,y=0,r=0,s=1,o=1,...more)=>[x,y,r,s,o,...more]
const point=(t,x=0,y=0)=>{
  const a=t[2]*rad, c=Math.cos(a)*t[3],s=Math.sin(a)*t[3]
  return [t[0]+c*x-s*y, t[1]+s*x+c*y]
}
const local=(t,x,y)=>point([0,0,-t[2],1/t[3]],x-t[0],y-t[1])
function compose(parent,v) {
  return [...point(parent,v[0],v[1]),parent[2]+v[2],parent[3]*v[3],parent[4]*v[4]]
}
function apply(ctx,t) {
  ctx.translate(t[0],t[1]);ctx.rotate(t[2]*rad);ctx.scale(t[3],t[3])
  ctx.globalAlpha*=clamp(t[4],0,1)
}
function sample(track,f,n,base) {
  if(!track?.length) return base.slice()
  if(track.length===1) return track[0].v.slice()
  f=mod(f,n)
  let i=track.findIndex(k=>k.f>f)
  if(i<0) i=0
  const key=d=>track[mod(i+d,track.length)], b=key(-1),c=key(0)
  if(b.f===f||b.ease==='hold') return b.v.slice()
  const dt=mod(c.f-b.f,n), t=mod(f-b.f,n)/dt
  if(b.ease==='linear'||b.ease==='ease') {
    const u=b.ease==='linear'?t:t*t*(3-2*t)
    return b.v.map((v,j)=>v+(c.v[j]-v)*u)
  }
  // Циклическая кубическая интерполяция без выбросов у крайних поз.
  const a=key(-2),d=key(1),left=mod(b.f-a.f,n),right=mod(d.f-c.f,n)
  const slope=(p,q)=>p*q<=0?0:2*p*q/(p+q)
  return b.v.map((v,j)=>{
    const w=c.v[j], m=(w-v)/dt
    const start=slope((v-a.v[j])/left,m)*dt, end=slope(m,(d.v[j]-w)/right)*dt
    return v+(w-v)*t*t*(3-2*t)+t*(1-t)*((1-t)*start-t*end)
  })
}
// Метка означает первый полностью закрытый кадр. Огибающая не меняет ключи выражения.
function blinkWeight(clip,f) {
  if(!clip.blinks?.length)return 1
  const span=Math.max(1,Math.min(clip.fps/24,clip.frames/5))
  let weight=1
  for(const center of clip.blinks) {
    const t=mod(f-center,clip.frames)
    if(t<span) return 0
    weight=Math.min(weight,clamp((t-span)/(2*span),0,1),clamp((clip.frames-t)/span,0,1))
  }
  return weight
}
const authored=n=>n.input||n.v
function visibleValues(node) {
  if(!node.display)return node.v
  return node.display
}
function poseAt(pr,clip,f,rest=false) {
  const nodes=solveTransforms(pr,clip,f)
  if(!rest&&pr.layers.some(l=>l.skin)){
    const bind=restPose(pr)
    for(const l of pr.layers)if(l.skin)nodes[l.id].skin=skinMotion(nodes[l.id],nodes,bind)
  }
  if(clip.cloth)for(const [id,cfg] of Object.entries(clip.cloth)){
    if(cfg.enabled)nodes[id].deform=clothDeform(pr,nodes[id],nodes,clip,f,cfg)
  }
  if(nodes.face&&clip.blinks?.length) {
    const face=nodes.face
    face.display=face.v.slice()
    face.display[5]*=blinkWeight(clip,f)
  }
  return nodes
}
function keyAt(clip,id,f) {return clip.tracks[id]?.find(k=>k.f===f)}
function setKey(clip,id,f,v,ease) {
  const track=clip.tracks[id]??=[]
  const k=keyAt(clip,id,f)
  if(k) { k.v=v.slice(); if(ease)k.ease=ease }
  else {track.push({f,v:v.slice(),ease:ease||'smooth'});track.sort((a,b)=>a.f-b.f)}
}
function drawLayer(ctx,nodes,id) {
  const n=nodes[id],w=n.world
  if(!w[4]||!drawable(n.layer))return
  ctx.save()
  if(n.layer.kind==='image') {
    apply(ctx,w)
    drawImageLayer(ctx,n)
  }else {
    Ink.begin(ctx)
    const far=id==='footR'||id==='handR'
    if(id==='footL'||id==='footR') limb(ctx,nodes,n,far,false)
    if(id==='handL'||id==='handR') limb(ctx,nodes,n,far,true)
    apply(ctx,w)
    if(n.layer.mountOnly){ctx.restore();return}
    if(id==='footL'||id==='footR') Ink.boot(far)
    else if(id==='handL'||id==='handR') Ink.glove(far)
    else if(id==='skirt'&&(n.deform||n.layer.pins.length))Ink.skirt(n.v,skirtMap(n))
    else Ink[id](visibleValues(n))
  }
  ctx.restore()
}
function renderScene(ctx,pr,clip,f,nodes=poseAt(pr,clip,f)) {
  for(const layer of pr.layers){
    if(layer.id==='face')continue
    drawLayer(ctx,nodes,layer.id)
    if(layer.id==='head')drawLayer(ctx,nodes,'face')
  }
  return nodes
}
// Положение локтя или колена из двух равных звеньев и цели кисти или стопы.
function joints(body,target,far,arm) {
  const a=point(body,arm?(far?39:-41):(far?17:-17),arm?-53:5)
  const b=target.slice(0,2),dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(.01,Math.hypot(dx,dy))
  const len=(arm?43:57)*body[3]
  const h=Math.sqrt(Math.max(0,len*len-d*d*.25))*(arm?-1:1)
  const mid=[(a[0]+b[0])/2+dy*h/d, (a[1]+b[1])/2-dx*h/d]
  return [a,mid,b]
}
function limb(ctx,nodes,n,far,arm) {
  const [,upper,lower]=limbSpec[n.layer.id]
  const target=n.world
  function link(start,end,draw,len) {
    const x=end[0]-start[0],y=end[1]-start[1]
    ctx.save()
    ctx.globalAlpha*=target[4]
    ctx.translate(...start);ctx.rotate(Math.atan2(-x,y))
    ctx.scale(target[3],Math.hypot(x,y)/len)
    draw(far)
    ctx.restore()
  }
  link(nodes[upper].world,tipOf(nodes[upper]),arm?Ink.armTop:Ink.legTop,arm?43:56)
  link(nodes[lower].world,tipOf(nodes[lower]),arm?Ink.armBase:Ink.legBase,arm?43:56)
}

// folder управляет стопкой и общей трансформацией. parent остаётся связью рига.
const drawable=l=>l.kind==='ink'||l.kind==='image'
const movable=l=>l&&!extraBone(l)&&l.id!=='root'&&l.id!=='face'
const editable=(pr,l)=>!l.locked&&!ancestors(pr,l).some(g=>g.locked)
const folderOf=(pr,l)=>(l.id==='face'?pr.layers.find(x=>x.id==='head'):l)?.folder||null
function ancestors(pr,l) {
  const chain=[]
  let id=folderOf(pr,l)
  while(id) {
    const folder=pr.layers.find(x=>x.id===id)
    assertFile(folder?.kind==='folder'&&folder!==l&&!chain.includes(folder),'Группа не может быть вложена в саму себя.')
    chain.push(folder)
    id=folder.folder
  }
  return chain
}
function arrange(pr) {
  const byParent=new Map(),root=pr.layers.find(l=>l.id==='root'),face=pr.layers.find(l=>l.id==='face')
  for(const l of pr.layers)if(movable(l)){
    const id=l.folder||null
    if(!byParent.has(id))byParent.set(id,[])
    byParent.get(id).push(l)
  }
  const ordered=root?[root]:[]
  function visit(id) {
    for(const l of byParent.get(id)||[]) {
      if(l.kind==='folder')visit(l.id)
      ordered.push(l)
      if(l.id==='head')ordered.push(face)
    }
  }
  visit(null)
  assertFile(ordered.length===pr.layers.length,'Проверьте вложенность групп.')
  pr.layers=ordered
}
function placeLayer(pr,l,folder,relative=null,above=true) {
  assertFile(movable(l),'Мимика перемещается вместе с головой.')
  if(folder){
    const target=pr.layers.find(p=>p.id===folder)
    assertFile(target?.kind==='folder'&&target!==l&&!ancestors(pr,target).includes(l),'Нельзя переместить группу внутрь себя.')
  }
  assertFile(!relative||movable(relative)&&relative!==l&&(relative.folder||null)===(folder||null),'Выберите соседний слой в этой группе.')
  l.folder=folder||null
  const list=pr.layers.filter(p=>p!==l)
  list.splice(relative?list.indexOf(relative)+Number(above):list.length,0,l)
  pr.layers=list
  arrange(pr)
}
function createFolder(pr,id,name,parent=null,children=[],pivot=[pr.width/2,pr.height/2]){
  assertFile(idOK(id)&&!rig.some(r=>r[0]===id)&&!byID(pr,id)&&labelOK(name),'Проверьте имя или идентификатор группы.')
  assertFile(!parent||pr.layers.some(l=>l.id===parent&&l.kind==='folder'),'Группа не найдена.')
  assertFile(Array.isArray(pivot)&&pivot.length===2&&pivot.every(Number.isFinite),'Укажите две координаты центра группы.')
  assertFile(new Set(children).size===children.length&&children.every(l=>movable(l)&&l.id!==parent),'Проверьте список слоёв группы.')
  const group={id,name,parent:null,kind:'folder',folder:parent,base:atRest(...pivot)}
  const index=pr.layers.findLastIndex(l=>children.includes(l)&&(l.folder||null)===parent)
  pr.layers.splice(index<0?pr.layers.length:index+1,0,group)
  for(const l of children)l.folder=id
  arrange(pr)
  return group
}
function dissolveFolder(pr,group) {
  assertFile(group?.kind==='folder','Выберите группу слоёв.')
  forgetSmartTarget(pr,group.id,pr.layers.filter(l=>l.folder===group.id).map(l=>l.id))
  for(const l of pr.layers)if(l.folder===group.id)l.folder=group.folder||null
  for(const c of pr.clips)delete c.tracks[group.id]
  pr.layers.splice(pr.layers.indexOf(group),1)
  arrange(pr)
}
function inFolder(world,pivot,v){
  return compose(world,[v[0]-pivot[0],v[1]-pivot[1],v[2],v[3],v[4]])
}
function hierarchy(pr){
  return pr.layers.map(l=>({
    id:l.id,name:l.name,kind:l.kind,folder:folderOf(pr,l),parent:l.parent,
    hidden:!!l.hidden,locked:!!l.locked,
    ...(l.kind==='folder'?{pivot:l.base.slice(0,2)}:{})
  }))
}

// Дополнительные кости и цели делят формат дорожек с рисунками, но не входят в стопку.
const controls=pr=>pr.layers.concat(pr.bones||[])
const rigItem=l=>l&&['ink','group','bone','target'].includes(l.kind)
const extraBone=l=>l?.kind==='bone'||l?.kind==='target'
const byID=(pr,id)=>pr.layers.find(l=>l.id===id)||pr.bones?.find(l=>l.id===id)
const baseClip={frames:1,fps:24,tracks:{}}
const restPose=pr=>poseAt(pr,baseClip,0,true)
const angleDelta=a=>mod(a+180,360)-180
const direction=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])/rad
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const tipOf=n=>point(n.world,n.layer.length,0)
const links=[
  ['handL','upperArmL','forearmL','Ближнее плечо','Ближнее предплечье',-41,-53,43,-1],
  ['handR','upperArmR','forearmR','Дальнее плечо','Дальнее предплечье',39,-53,43,-1],
  ['footL','thighL','shinL','Ближнее бедро','Ближняя голень',-17,5,57,1],
  ['footR','thighR','shinR','Дальнее бедро','Дальняя голень',17,5,57,1]
]
const limbSpec=Object.fromEntries(links.map(l=>[l[0],l]))
const limbLink=id=>links.find(v=>v[1]===id||v[2]===id)
function initializeBones(pr) {
  pr.bones=[]
  if(!pr.layers.some(l=>l.id==='body'&&l.kind==='ink'))return
  const pose=restPose(pr),body=pose.body.world
  for(const [end,upper,lower,top,bottom,x,y,len,bend] of links){
    const [a,m,b]=joints(body,pose[end].world,end.endsWith('R'),bend<0)
    const r=direction(a,m)
    pr.bones.push({id:upper,name:top,kind:'bone',parent:'body',base:atRest(x,y,angleDelta(r-body[2])),length:len},
      {id:lower,name:bottom,kind:'bone',parent:upper,base:atRest(len,0,angleDelta(direction(m,b)-r)),length:len,
        ik:{target:end,bend,weight:1,stretch:true}})
  }
}
function boneParents(pr,bone) {
  return controls(pr).filter(p=>{
    if(!rigItem(p)||p.kind==='target')return false
    for(let a=p;a;a=byID(pr,a.parent))if(a===bone)return false
    return true
  })
}
function addBone(pr,id,name,parent,x,y,length,angle=0) {
  assertFile(idOK(id)&&!byID(pr,id)&&!rig.some(r=>r[0]===id)&&labelOK(name),'Проверьте имя и ID кости.')
  const p=byID(pr,parent)
  assertFile(!parent||rigItem(p)&&p.kind!=='target','Выберите родительскую кость.')
  const b={id,name,kind:'bone',parent:parent||null,base:atRest(x??p?.length??0,y??0,angle),length}
  pr.bones.push(b)
  return b
}
function setBone(pr,b,o) {
  assertFile(b?.kind==='bone'&&editable(pr,b),'Выберите разблокированную кость.')
  if(Object.hasOwn(o,'parent')&&o.parent!==b.parent){
    assertFile(!limbLink(b.id)&&!b.ik,'Сначала отсоедините IK. Родитель встроенной цепи закреплён.')
    assertFile(o.parent===null||boneParents(pr,b).some(p=>p.id===o.parent),'Недопустимый родитель кости.')
    reparent(pr,b,o.parent,restPose(pr))
  }
  if(o.name!==undefined)b.name=o.name
  if(o.limits===null)delete b.limits
  else if(o.limits!==undefined)b.limits=o.limits
  if(o.length!==undefined){
    for(const child of pr.bones)if(child.parent===b.id&&Math.abs(child.base[0]-b.length)<.001&&Math.abs(child.base[1])<.001){
      for(const v of layerValues(pr,child))v[0]+=o.length-b.length
    }
    b.length=o.length
  }
  for(const [i,key] of ['x','y','rotation'].entries())if(o[key]!==undefined){
    const delta=o[key]-b.base[i]
    for(const v of layerValues(pr,b))v[i]+=delta
  }
}
function setIK(pr,b,o,pose) {
  assertFile(b?.kind==='bone'&&editable(pr,b),'Выберите нижнюю кость цепи.')
  const upper=byID(pr,b.parent)
  assertFile(upper?.kind==='bone'&&editable(pr,upper),'Нужна цепь из двух разблокированных костей.')
  if(!b.ik) {
    const id=o.target||unusedId('goal',controls(pr))
    assertFile(idOK(id)&&!byID(pr,id)&&!rig.some(r=>r[0]===id),'Задайте свободный ID для цели IK.')
    const end=tipOf(pose[b.id])
    pr.bones.push({id,name:('Цель · '+b.name).slice(0,64),kind:'target',parent:null,base:atRest(...end)})
    b.ik={target:id,bend:angleDelta(pose[b.id].world[2]-pose[upper.id].world[2])<0?-1:1,weight:1,stretch:false}
  }
  assertFile(o.target===undefined||o.target===b.ik.target,'У этой цепи уже есть цель.')
  for(const k of ['bend','weight','stretch'])if(o[k]!==undefined)b.ik[k]=o[k]
  return byID(pr,b.ik.target)
}
function removeIK(pr,b){
  assertFile(b?.ik&&!limbLink(b.id),'У встроенной цепи можно отключить IK, задав влияние 0 %.')
  const id=b.ik.target
  forgetSmartTarget(pr,id)
  delete b.ik
  pr.bones=pr.bones.filter(p=>p.id!==id)
  for(const c of pr.clips)delete c.tracks[id]
}
function removeBone(pr,b) {
  assertFile(b?.kind==='bone'&&!limbLink(b.id)&&editable(pr,b),'Эту кость удалить нельзя.')
  assertFile(!controls(pr).some(n=>n.parent===b.id||n.skin?.bones.includes(b.id)),'Сначала отсоедините дочерние кости и рисунки.')
  if(b.ik)removeIK(pr,b)
  forgetSmartTarget(pr,b.id)
  pr.bones.splice(pr.bones.indexOf(b),1)
  for(const c of pr.clips)delete c.tracks[b.id]
}
function boneHierarchy(pr) {
  const result=[]
  const list=controls(pr).filter(rigItem)
  const children=new Map()
  for(const l of list){
    const parent=limbSpec[l.id]?.[2]??l.parent
    if(!children.has(parent))children.set(parent,[])
    children.get(parent).push(l)
  }
  function visit(parent,depth){
    for(const l of children.get(parent)||[]){
      result.push({l,parent,depth})
      visit(l.id,depth+1)
    }
  }
  if(children.has(null))children.get(null).sort((a,b)=>Number(!!b.smart)-Number(!!a.smart))
  visit(null,0)
  return result
}
function validateBones(pr,ids,values){
  assertFile(Array.isArray(pr.bones)&&pr.bones.length<=160,'Слишком много костей или целей.')
  const occupied=new Set(),goals=new Set()
  for(const b of pr.bones){
    assertFile(extraBone(b)&&idOK(b.id)&&!ids.has(b.id)&&labelOK(b.name)&&!rig.some(r=>r[0]===b.id)&&b.folder==null,'Некорректная кость или повтор ID.')
    assertFile(b.parent===null||idOK(b.parent))
    values(b.base,5)
    if(b.kind==='target')assertFile(!b.ik&&b.parent===null&&!b.limits)
    else assertFile(inRange(b.length,.1,32768),'Длина кости должна быть положительной.')
    if(b.limits!==undefined)assertFile(Array.isArray(b.limits)&&b.limits.length===2&&b.limits.every(x=>inRange(x,-360,360))&&b.limits[0]<=b.limits[1],'Проверьте пределы вращения.')
    ids.set(b.id,b)
  }
  if(ids.has('body'))for(const [end,a,b] of links){
    assertFile(ids.get(a)?.parent==='body'&&ids.get(b)?.parent===a&&ids.get(b)?.ik?.target===end,'Повреждена цепь Клёпы.')
  }
  for(const b of pr.bones){
    const p=ids.get(b.parent)
    assertFile(!b.parent||rigItem(p)&&p.kind!=='target','Укажите родительскую кость.')
    if(!b.ik)continue
    const {target,bend,weight,stretch}=b.ik
    assertFile(p?.kind==='bone'&&!occupied.has(p.id)&&!occupied.has(b.id),'Каждая кость может участвовать в одной цепи IK.')
    assertFile((ids.get(target)?.kind==='target'||ids.get(target)?.kind==='ink'&&limbSpec[target]?.[2]===b.id)&&!goals.has(target)&&
      [1,-1].includes(bend)&&inRange(weight,0,1)&&typeof stretch==='boolean','Проверьте цель и параметры IK.')
    occupied.add(b.id);occupied.add(p.id);goals.add(target)
  }
  assertFile(pr.bones.every(b=>b.kind!=='target'||goals.has(b.id)),'Найдена цель без цепи IK.')
  for(const l of pr.layers)if(l.skin!==undefined)validateSkin(l,ids)
}
function angleLimit(b,angle) {
  if(!b.limits||inRange(angle,...b.limits))return angle
  const [lo,hi]=b.limits,center=(lo+hi)/2
  return clamp(center+angleDelta(angle-center),lo,hi)
}
// Решается по треугольнику цель – плечо – локоть. Длины звеньев могут различаться.
function solvePair(a,b,g) {
  const {weight:w,bend,stretch}=b.layer.ik,goal=g.world.slice()
  g.goal=goal
  const lenA=a.layer.length*a.world[3],lenB=b.layer.length*b.world[3]
  const d=Math.max(1e-6,dist(a.world,goal))
  const ratio=stretch?Math.max(1,d/(lenA+lenB)):1
  const x=lenA*ratio,y=lenB*ratio,reach=Math.max(1e-6,clamp(d,Math.abs(x-y),x+y))
  const theta=direction(a.world,goal),cos=clamp((x*x+reach*reach-y*y)/(2*x*reach),-1,1)
  const alpha=theta-bend*Math.acos(cos)/rad
  const beta=bend*Math.acos(clamp((reach*reach-x*x-y*y)/(2*x*y),-1,1))/rad
  const q=a.world[2]-angleLimit(a.layer,a.v[2])
  const mix=(n,t)=>angleLimit(n.layer,n.v[2]+w*angleDelta(t-n.v[2]))
  a.world[2]=q+mix(a,alpha-q)
  a.world[3]*=1+(ratio-1)*w
  const rot=mix(b,beta)
  const u=b.v[0]+w*(a.layer.length-b.v[0]),v=b.v[1]*(1-w)
  b.raw=b.world=compose(a.world,[u,v,rot,b.v[3],b.v[4]])
  if(g.layer.kind==='target')return
  const end=tipOf(b)
  if(dist(end,goal)<.0001)return
  const basis=g.folder?.world
  const [dx,dy]=basis?local([0,0,basis[2],basis[3]],end[0]-goal[0],end[1]-goal[1]):[end[0]-goal[0],end[1]-goal[1]]
  g.raw[0]+=dx;g.raw[1]+=dy
  if(basis){g.world[0]=end[0];g.world[1]=end[1]}
}
function solveTransforms(pr,clip,f,plan=null,plain=false) {
  const nodes=Object.create(null),pairs=Object.create(null)
  for(const layer of controls(pr)){
    nodes[layer.id]={layer,v:sample(clip.tracks[layer.id],f,clip.frames,layer.base)}
    if(layer.ik)for(const id of [layer.id,layer.parent,layer.ik.target])pairs[id]=layer
  }
  if(!plain&&clip!==baseClip&&pr.bones?.some(b=>b.smart))solveSmart(pr,nodes,clip,f)
  function place(n) {
    const l=n.layer,v=n.v,p=l.parent?solve(nodes[l.parent]):null
    let pose=v
    if(l.limits){pose=v.slice();pose[2]=angleLimit(l,v[2])}
    n.raw=p?compose(l.kind==='bone'?p.world:p.raw,pose):pose.slice(0,5)
    if(l.hidden||n.inactive)n.raw[4]=0
    const folder=nodes[l.id==='face'?nodes.head.layer.folder:l.folder]
    n.folder=folder
    n.world=folder?inFolder(solve(folder).world,folder.layer.base,n.raw):n.raw
    if(plan)plan.push(l.id)
  }
  function solve(n) {
    if(n.world)return n
    const b=pairs[n.layer.id]
    if(b){
      const top=nodes[b.parent],bottom=nodes[b.id],goal=nodes[b.ik.target]
      place(top);place(bottom);place(goal)
      solvePair(top,bottom,goal)
      if(plan)plan.push([b.parent,b.id,b.ik.target])
    }else place(n)
    return n
  }
  for(const n of Object.values(nodes))solve(n)
  return nodes
}

// Угол берётся до поправок. Даже если позы двух костей меняют одну точку, результат не зависит от порядка.
const smartKeys=['x','y','rotation','scale','opacity']
function smartChannels(l) {
  return smartKeys.concat(l.id==='face'?['eyes','gaze','smile']:l.id==='bow'?['ribbon']:[])
}
function deltaVector(l,changes) {
  const labels=smartChannels(l)
  assertFile(changes&&typeof changes==='object'&&!Array.isArray(changes),'Задайте поправки для '+l.name+'.')
  const v=l.base.map(()=>0)
  for(const [name,delta] of Object.entries(changes)){
    if(name==='pins'){
      assertFile(canMesh(l)&&delta&&typeof delta==='object'&&!Array.isArray(delta),'На этом слое нет сетки.')
      for(const [i,xy] of Object.entries(delta)){
        assertFile(String(+i)===i&&validInt(+i,0,l.pins.length-1)&&Array.isArray(xy)&&xy.length===2&&xy.every(x=>inRange(x,-1e5,1e5)),'Проверьте индекс и смещения точки сетки.')
        v[5+i*2]=xy[0];v[6+i*2]=xy[1]
      }
    }else{
      const i=labels.indexOf(name)
      assertFile(i!==-1&&inRange(delta,-1e5,1e5),'Неизвестная или неверная поправка «'+name+'».')
      v[i]=delta
    }
  }
  return v
}
function validateSmart(pr,ids) {
  let count=0
  for(const b of pr.bones)if(b.smart!==undefined) {
    const s=b.smart
    assertFile(pr.version===5&&b.kind==='bone'&&s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).every(k=>['poses','variants'].includes(k)),'Проверьте правила управляющей кости.')
    for(const key of ['poses','variants']){
      const list=s[key]===undefined?[]:s[key]
      assertFile(Array.isArray(list)&&list.length<=64,'Максимум 64 положения на кости.')
      if(key==='variants')assertFile(new Set(list.map(v=>v?.name)).size===list.length,'Дайте каждому варианту на кости своё название.')
      let prev=-Infinity
      for(const p of list) {
        assertFile(p&&inRange(p.angle,-360,360)&&p.angle>prev,'Углы должны идти по возрастанию без повторов, от −360° до 360°.')
        prev=p.angle
        if(key==='poses'){
          const c=p.changes
          assertFile(c&&typeof c==='object'&&!Array.isArray(c),'Задайте список изменений позы.')
          for(const [id,d] of Object.entries(c)){
            const l=ids.get(id)
            assertFile(l&&l!==b,'Не найдена цель поправки или кость управляет собой. Проверьте «'+b.name+'».')
            deltaVector(l,d);count++
          }
        }else{
          assertFile(labelOK(p.name)&&Array.isArray(p.members)&&new Set(p.members).size===p.members.length&&p.members.every(id=>ids.has(id)&&id!==b),'Проверьте состав варианта на кости «'+b.name+'».')
          count+=p.members.length
        }
        assertFile(count<=8192,'Слишком много поправок и вариантов.')
      }
    }
  }
}
function setSmart(pr,b,rules) {
  assertFile(b?.kind==='bone'&&editable(pr,b),'Выберите разблокированную кость.')
  if(rules===null){delete b.smart;delete b.faceSet}
  else {pr.version=5;b.smart=rules;if(!rules.variants)delete b.faceSet}
}
// При разгруппировке сохраняем выбор рисунков, которые раньше включала папка.
function forgetSmartTarget(pr,id,replacements=[]) {
  for(const b of pr.bones)if(b.smart){
    for(const p of b.smart.poses||[])if(p.changes[id]){
      assertFile(editable(pr,b),'Сначала разблокируйте управляющую кость «'+b.name+'».')
      delete p.changes[id]
    }
    for(const v of b.smart.variants||[])if(v.members.includes(id)){
      assertFile(editable(pr,b),'Сначала разблокируйте управляющую кость «'+b.name+'».')
      v.members=[...new Set(v.members.filter(x=>x!==id).concat(replacements))]
    }
  }
}
function variantMembers(pr,roots) {
  const members=new Set(roots)
  let prev=-1
  const list=controls(pr)
  while(prev!==members.size) {
    prev=members.size
    for(const l of list)if(members.has(l.parent)||members.has(l.folder)||members.has(limbSpec[l.id]?.[2])||
      l.skin?.bones.every(id=>members.has(id))||l.kind==='target'&&pr.bones.some(b=>members.has(b.id)&&b.ik?.target===l.id))members.add(l.id)
  }
  return [...members]
}
function smartRules(pr) {
  const rules=[]
  for(const b of pr.bones)if(b.smart) {
    const poses=(b.smart.poses||[]).map(({angle,changes})=>({angle,changes:Object.fromEntries(
      Object.entries(changes).map(([id,d])=>[id,deltaVector(byID(pr,id),d)]))}))
    const variants=(b.smart.variants||[]).map(p=>({...p,members:variantMembers(pr,p.members)}))
    const ik=pr.bones.some(l=>l.ik&&(l===b||l.parent===b.id))
    rules.push({id:b.id,poses,variants,ik})
  }
  return rules
}
function poseWeights(poses,angle) {
  const i=poses.findIndex(p=>p.angle>=angle)
  if(i<0)return poses.length?[[poses.at(-1),1]]:[]
  if(!i||poses[i].angle===angle)return [[poses[i],1]]
  const a=poses[i-1],b=poses[i],t=(angle-a.angle)/(b.angle-a.angle)
  return [[a,1-t],[b,t]]
}
const activeVariant=(list,a)=>list.findLast(v=>v.angle<=a+1e-6)||list[0]
function solveSmart(pr,nodes,c,f) {
  const rules=smartRules(pr),changed=new Set()
  const pre=rules.some(r=>r.ik)?solveTransforms(pr,c,f,null,true):null
  for(const {id,poses,variants,ik} of rules){
    const n=nodes[id],b=n.layer
    let a=angleLimit(b,(n.input||n.v)[2])
    if(ik){
      const r=pre[id].world[2]-(pre[b.parent]?.world[2]||0)
      a+=angleDelta(r-a)
    }
    n.angle=a
    for(const [p,w] of poseWeights(poses,a))for(const [target,delta] of Object.entries(p.changes)){
      const t=nodes[target]
      if(!t.input){t.input=t.v;t.v=t.v.slice();changed.add(t)}
      for(let j=0;j<t.v.length;j++)t.v[j]+=w*delta[j]
    }
    if(variants.length){
      const active=activeVariant(variants,a)
      n.variant=active.name
      const visible=new Set(active.members)
      for(const v of variants)for(const target of v.members)if(!visible.has(target))nodes[target].inactive=true
    }
  }
  for(const {v,layer} of changed){
    v[3]=clamp(v[3],.0001,100);v[4]=clamp(v[4],0,1)
    if(layer.id==='face'){
      v[5]=clamp(v[5],0,1);v[6]=clamp(v[6],-14,14);v[7]=clamp(v[7],0,1)
    }
  }
}

// Четыре веса на вершину совпадают с ограничением Polygon2D.
function normalizedWeights(weights) {
  const best=Object.entries(weights).filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]).slice(0,4)
  const sum=best.reduce((s,[,w])=>s+w,0)
  return Object.fromEntries(best.map(([id,w])=>[id,w/sum]))
}
function validateSkin(l,ids) {
  const s=l.skin
  assertFile(l.kind==='image'&&l.parent===null&&s&&Array.isArray(s.bones)&&validInt(s.bones.length,1,64)&&
    s.bones.every(id=>idOK(id)&&rigItem(ids.get(id))&&ids.get(id).kind!=='target')&&new Set(s.bones).size===s.bones.length,'Проверьте привязку рисунка к скелету.')
  for(const [axis,dim] of [[s.xs,l.width],[s.ys,l.height]])assertFile(Array.isArray(axis)&&validInt(axis.length,2,75)&&axis[0]===0&&axis.at(-1)===dim&&
    axis.every((v,i)=>Number.isFinite(v)&&(!i||v>axis[i-1])),'Проверьте сетку весов.')
  assertFile(Array.isArray(s.weights)&&s.weights.length===s.xs.length*s.ys.length&&s.weights.every(w=>w&&typeof w==='object'&&!Array.isArray(w)&&
    Object.keys(w).length<=4&&Object.entries(w).every(([id,v])=>s.bones.includes(id)&&inRange(v,0,1))&&
    Math.abs(Object.values(w).reduce((a,x)=>a+x,0)-1)<.00001),'Сумма весов вершины должна быть равна единице.')
}
function bindSkin(pr,l,bones) {
  assertFile(l?.kind==='image'&&editable(pr,l)&&Array.isArray(bones),'Для весов выберите разблокированный рисунок.')
  if(!bones.length){delete l.skin;return}
  assertFile(bones.length<=64&&new Set(bones).size===bones.length&&bones.every(id=>{
    const n=byID(pr,id);return rigItem(n)&&n.kind!=='target'
  }),'Выберите доступные кости без повторов.')
  const pose=restPose(pr),n=pose[l.id]
  if(l.parent)reparent(pr,l,null,pose)
  const {vertices,xs,ys}=meshAt(n)
  const lines=bones.map(id=>{
    const b=pose[id],a=b.world,end=b.layer.length?tipOf(b):a
    return {id,a,dx:end[0]-a[0],dy:end[1]-a[1]}
  })
  const weights=vertices.map(({u,t})=>{
    const [x,y]=point(n.world,u-l.pivot[0],t-l.pivot[1])
    const row={}
    for(const {id,a,dx,dy} of lines){
      const v=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1)
      const d=Math.hypot(x-a[0]-dx*v,y-a[1]-dy*v)
      row[id]=1/(d*d+9)**1.45
    }
    return normalizedWeights(row)
  })
  l.skin={bones:[...bones],xs,ys,weights}
}
// При смене плотности или добавлении точек ручные веса интерполируются на новую сетку.
function weightsAt(s,x,y) {
  const {xs,ys,weights}=s
  const i=Math.max(1,xs.findIndex(u=>u>=x)),j=Math.max(1,ys.findIndex(t=>t>=y))
  const h=(x-xs[i-1])/(xs[i]-xs[i-1]),v=(y-ys[j-1])/(ys[j]-ys[j-1])
  const w=xs.length,k=j*w+i
  if((h===0||h===1)&&(v===0||v===1))return weights[k-(1-v)*w-(1-h)]
  const row={}
  for(const [idx,s] of [[k-w-1,(1-h)*(1-v)],[k-w,h*(1-v)],[k-1,(1-h)*v],[k,h*v]]){
    if(!s)continue
    for(const [id,a] of Object.entries(weights[idx]))row[id]=(row[id]||0)+a*s
  }
  return normalizedWeights(row)
}
function paintWeights(l,id,x,y,radius,value,strength=1) {
  const s=l.skin
  assertFile(s?.bones.includes(id)&&s.bones.length>1,'Чтобы править веса, привяжите не меньше двух костей.')
  assertFile(inRange(x,0,l.width)&&inRange(y,0,l.height)&&inRange(radius,.01,32768)&&inRange(value,0,1)&&inRange(strength,0,1),'Проверьте радиус, вес и положение кисти.')
  const {xs,ys}=meshGrid(l)
  if(xs.length!==s.xs.length||ys.length!==s.ys.length||xs.some((v,i)=>s.xs[i]!==v)||ys.some((v,i)=>s.ys[i]!==v)){
    s.weights=ys.flatMap(y=>xs.map(x=>weightsAt(s,x,y)))
    s.xs=xs;s.ys=ys
  }
  let changed=0
  for(let j=0;j<ys.length;j++)for(let i=0;i<xs.length;i++){
    const d=Math.hypot(x-xs[i],y-ys[j])/radius
    if(d>=1)continue
    const k=j*xs.length+i,w=s.weights[k],prev=w[id]||0
    const v=prev+(value-prev)*strength*(1-d*d)**2
    if(Math.abs(v-prev)<1e-8)continue
    const other=Object.entries(w).filter(([a])=>a!==id).sort((a,b)=>b[1]-a[1]).slice(0,3)
    if(!other.length)other.push([s.bones.find(a=>a!==id),1])
    const sum=other.reduce((z,[,a])=>z+a,0),next={[id]:v}
    for(const [a,b] of other)next[a]=(1-v)*b/sum
    s.weights[k]=normalizedWeights(next)
    changed++
  }
  return changed
}
function relativePose(p,w) {
  return [...local(p,w[0],w[1]),w[2]-p[2],w[3]/p[3],1]
}
function skinMotion(n,nodes,rest) {
  const {skin,pivot}=n.layer
  const maps={}
  for(const id of skin.bones){
    const a=relativePose(rest[id].world,n.world),b=relativePose(n.world,nodes[id].world)
    maps[id]=compose(b,a)
  }
  return (x,y,u,t)=>{
    let X=0,Y=0
    for(const [id,w] of Object.entries(weightsAt(skin,u,t))){
      const q=point(maps[id],x-pivot[0],y-pivot[1])
      X+=w*q[0];Y+=w*q[1]
    }
    return [X+pivot[0],Y+pivot[1]]
  }
}

const rig=[
  ['root','Весь персонаж',null,[256,464]],
  ['footR','Дальняя нога','root',[16,-24]],
  ['footL','Ближняя нога','root',[-43,-24]],
  ['bow','Бант','body',[-37,-10,0,1,1,0]],
  ['duster','Метёлка','handR',[1,1,39,.86]],
  ['handR','Дальняя рука','body',[98,-26,3]],
  ['body','Корпус','root',[-12,-143]],
  ['skirt','Юбка и фартук','body',[0,-7,-2,.97]],
  ['handL','Ближняя рука','body',[-67,17,-6]],
  ['antenna','Антенна','head',[-109,-59,-28]],
  ['head','Голова','body',[5,-163,-3,.91]],
  ['face','Мимика','head',[0,0,0,1,1,1,0,0]]
]
function makeMaid() {
  const layers=rig.map(([id,name,parent,args])=>({id,name,parent,base:atRest(...args),kind:id==='root'?'group':'ink'}))
  Object.assign(layers.find(l=>l.id==='skirt'),skirtMesh())
  const clips=['idle','walk','run'].map(id=>makeClip(id,layers))
  const pr={format:'spool',version:4,name:'Клёпа',width:512,height:512,layers,clips}
  const group=(id,name,members,pivot)=>createFolder(pr,id,name,null,members.map(id=>pr.layers.find(l=>l.id===id)),pivot)
  group('legs','Ноги',['footR','footL'],[243,388])
  group('farArm','Рука с метёлкой',['handR','duster'],[314,270])
  group('rear','Дальний план',['legs','bow','farArm'],[244,319])
  group('dress','Костюм',['skirt','body'],[244,313])
  initializeBones(pr)
  return pr
}
const motions={
  idle:{name:'Ожидание',frames:60},
  walk:{name:'Ходьба',frames:20},
  run:{name:'Бег',frames:12}
}
function makeClip(id,layers) {
  const clip={id,...motions[id],fps:24,tracks:{}}
  setCloth(clip,'skirt',{
    idle:{inertia:63,delay:150,wave:20},walk:{inertia:69,delay:97,wave:29},run:{inertia:77,delay:77,wave:39}
  }[id])
  const put=(part,f,props)=>{
    const v=layers.find(l=>l.id===part).base.slice()
    for(const [i,val] of props.entries())if(val!==null)v[i]=val
    setKey(clip,part,f,v)
  }
  const keys=(part,...rows)=>rows.forEach(([f,...props])=>put(part,f,props))
  const face=(f,x,y,rot,open=1,look=0,smile=0)=>{
    put('head',f,[x,y,rot])
    put('face',f,[0,0,0,1,1,open,look,smile])
  }
  const tilt=(part,...list)=>list.forEach(([f,r,s])=>put(part,f,[null,null,r,null,null,...(s===undefined?[]:[s])]))
  if(id==='idle'){
    keys('body',[0,-13,-142,-1],[8,-12,-146,0],[17,-11,-145,1],[25,-10,-141,1],[32,-13,-138,-1],[42,-15,-143,-2],[49,-16,-144,-2],[56,-15,-141,-1])
    face(0,5,-162,-2)
    face(8,5,-165,-5,1,0,.5)
    face(12,5,-165,-4,1,1,.6)
    face(16,6,-164,-2,1,6,.4)
    face(22,8,-162,2,1,6)
    face(29,8,-160,4,1,5)
    put('head',33,[6,-159,2])
    clip.blinks=[33]
    face(36,5,-161,0,1,0)
    face(44,4,-163,-1,1,0,.45)
    face(52,5,-162,-3)
    keys('handL',[0,-65,17,-6],[10,-62,19,-1],[22,-66,16,-9],[31,-70,12,-14],[40,-65,17,-5],[50,-62,19,0],[57,-64,17,-5])
    keys('handR',[0,99,-24,1],[10,103,-29,4],[16,104,-34,4],[22,107,-38,1],[31,103,-29,3],[40,99,-23,1],[50,101,-27,3],[56,99,-23,1])
    tilt('duster',[0,42],[10,38],[17,41],[23,35],[30,43],[36,42],[47,37],[55,44])
    tilt('skirt',[0,-1],[12,-4],[23,-3],[33,1],[45,-1],[52,-3])
    tilt('bow',[0,2,-4],[10,6,1],[22,-2,6],[34,-6,4],[44,5,-5],[51,0,1])
    tilt('antenna',[0,-29],[11,-22],[19,-31],[27,-41],[33,-34],[41,-22],[50,-29],[56,-25])
  }
  if(id==='walk') {
    // Пятка, опора, перекат на носок, перенос. Второй шаг сдвинут на полцикла.
    for(let side=0;side<=1;side++) {
      const foot=side?'footR':'footL',base=side?0:-30
      for(const [i,x,y,r] of [
        [0,55,-27,-10],[1,45,-24,0],[2,35,-24,0],[5,5,-24,0],[8,-25,-24,0],[9,-35,-24,0],
        [10,-43,-29,9],[11,-47,-39,25],[12,-52,-53,36],[14,-29,-66,23],[15,-6,-68,12],
        [16,19,-64,-3],[17,40,-55,-13],[18,54,-43,-17],[19,60,-32,-13]
      ]) put(foot,mod(i+side*10,20),[base+x,y,r])
      const t=side*10
      keys('body',[t,-15,-134,4],[t+2,-14,-127,7],[t+5,-13,-139,4],[t+7,-14,-145,3],[t+9,-15,-139,4])
      face(t,6,-161,-5,1,3,.6)
      face(t+2,5,-159,-3,1,2,.3)
      face(t+4,5,-159,-2,1,2,.55)
      face(t+7,7,-164,-5,1,3,.9)
      face(t+9,7,-163,-6,1,3,.8)
      tilt('antenna',[t,-34],[t+3,-53],[t+6,-35],[t+8,-25])
      tilt('skirt',[t,0],[t+3,-7],[t+5,-3],[t+8,4])
      tilt('bow',[t,7,9],[t+3,-7,3],[t+6,8,12],[t+8,13,16])
    }
    keys('handL',[0,-108,-27,30],[2,-103,-20,28],[5,-64,23,4],[8,-4,16,-24],[10,13,5,-38],[11,14,5,-38],[13,-2,18,-27],[16,-71,19,9],[18,-97,-9,22])
    keys('handR',[0,110,-31,7],[2,105,-23,6],[5,84,10,4],[8,53,23,1],[10,44,23,0],[12,46,22,1],[15,78,11,3],[18,105,-22,7])
    tilt('duster',[0,33],[3,35],[6,47],[9,60],[12,62],[15,49],[18,36])
  }
  if(id==='run') {
    for(let side=0;side<=1;side++){
      const foot=side?'footR':'footL',base=side?-13:-45
      for(const [i,x,y,r] of [
        [0,66,-28,-12],[1,32,-24,0],[2,-3,-24,0],[3,-33,-34,19],[4,-62,-54,44],[5,-90,-86,63],
        [6,-96,-110,78],[7,-80,-113,80],[8,-47,-104,62],[9,4,-95,41],[10,53,-82,9],[11,81,-56,-16]
      ]) put(foot,mod(i+side*6,12),[base+x,y,r])
      const t=side*6
      keys('body',[t,-30,-134,15],[t+1,-31,-119,18],[t+2,-30,-123,17],[t+3,-28,-137,15],[t+4,-27,-148,13],[t+5,-28,-150,13])
      face(t,4,-161,-9,1,5,1)
      face(t+1,2,-157,-8,.91,5,.85)
      face(t+2,2,-155,-6,.96,5,.8)
      face(t+4,5,-163,-10,1,4,1)
      face(t+5,6,-165,-11,1,4,1)
      tilt('antenna',[t,-45],[t+2,-73],[t+4,-52],[t+5,-38])
      tilt('skirt',[t,1],[t+2,-11],[t+4,-4],[t+5,3])
      tilt('bow',[t,11,15],[t+2,-3,1],[t+4,9,17],[t+5,14,23])
    }
    keys('handL',[0,-117,-16,38],[1,-109,-3,26],[3,-43,14,-27],[5,16,-38,-65],[6,18,-48,-70],[7,11,-33,-65],[9,-45,11,-24],[11,-109,-6,29])
    keys('handR',[0,112,-54,14],[1,101,-44,12],[3,76,2,8],[5,23,12,2],[6,12,8,0],[7,24,10,2],[9,80,0,8],[11,111,-47,14])
    tilt('duster',[0,16],[2,28],[4,47],[6,52],[8,45],[10,25],[11,20])
  }
  return clip
}

const turnParts=[
  ['fist','Кулак','handL',[]],['palm','Ладонь','handL',[]],['fingers','Пальцы','palm',[0,-21]],
  ['earRight','Дальний наушник','head',[80,21,0,.75]],
  ['shell','Корпус головы','head',[]],
  ['visor','Стекло','head',[]],
  ['fringe','Чёлка','head',[]],
  ['cap','Чепец','head',[]],
  ['earLeft','Наушник с бантом','head',[-104,23]],
  ['sideL','Левый · сбоку','footL',[]],['sideR','Правый · сбоку','footR',[]],
  ['frontL','Левый · анфас','footL',[]],['frontR','Правый · анфас','footR',[]]
]
function makeTurnMaid() {
  const pr=makeMaid(),get=id=>byID(pr,id)
  pr.name='Клёпа · Ракурсы';pr.version=5
  for(const [id,name,parent,args] of turnParts){
    const mount=get(parent)
    if(parent!=='palm')mount.mountOnly=true
    pr.layers.splice(id==='palm'||id==='fingers'?pr.layers.length:pr.layers.indexOf(mount)+(parent==='head'?0:1),0,{id,name,parent,kind:'ink',base:atRest(...args),folder:mount.folder||null})
  }
  createFolder(pr,'helmet','Голова и чепец',null,pr.layers.filter(l=>l.parent==='head'&&l.id!=='face'||l.id==='head'),[249,157])
  createFolder(pr,'wave','Открытая ладонь',null,[get('fingers'),get('palm')],[145,266])
  const dial=(id,name,y,changes,half,variants)=>{
    const b=addBone(pr,id,name,null,52,y,32,0)
    b.limits=[0,60]
    const poses=[{angle:0,changes:{}}]
    if(half)poses.push({angle:30,changes:half})
    poses.push({angle:60,changes})
    setSmart(pr,b,{poses,...(variants?{variants}:{})})
  }
  dial('turnHead','Ракурс головы',221,{
    head:{x:-5,y:1,rotation:3},
    visor:{x:-20,y:-1,rotation:3.5,scale:.005},
    face:{x:-33,y:-1.5,rotation:3.4,scale:.03},
    fringe:{x:-12,y:-3,rotation:6},cap:{x:4,y:2,rotation:8},
    earLeft:{x:-19,y:-4,rotation:5,scale:-.16},
    earRight:{x:44,y:-3,rotation:-6,scale:.11},
    antenna:{x:-5,y:-4,rotation:8}
  },{
    head:{x:-1,y:4,rotation:-2},visor:{x:-8,y:3,rotation:1.5},
    face:{x:-14,y:3,rotation:1.6,scale:.03},
    fringe:{x:-5,y:1,rotation:3},cap:{x:2,y:1,rotation:3},
    earLeft:{x:-13,y:-2,rotation:4,scale:-.08},
    earRight:{x:24,y:2,rotation:-3,scale:.04},antenna:{x:-4,rotation:3}
  })
  dial('turnBody','Ракурс корпуса',291,{
    body:{x:7,rotation:1},handL:{x:-12,y:-15,rotation:9},handR:{x:-8,y:15,rotation:7},
    upperArmL:{x:-3},upperArmR:{x:6},duster:{rotation:8}
  })
  const skirt=get('skirt')
  for(const [u,v] of [[11,42],[33,9],[97,11],[98,40],[151,36],[78,64],[134,59]])addPin(pr,skirt,u,v)
  dial('turnHips','Ракурс таза',361,{
    bow:{x:17,y:4,scale:-.24,rotation:-8},
    skirt:{x:2,rotation:2,pins:{0:[-1,1],1:[-1,0],2:[-7,0],3:[-10,1],4:[1,0],5:[-6,1],6:[-5,3]}},
    footL:{x:6},footR:{x:9},thighL:{x:-3},thighR:{x:3},
    sideL:{rotation:2},sideR:{rotation:1}
  },null,[
    {angle:0,name:'Сбоку',members:['sideL','sideR']},
    {angle:22,name:'Шаг',members:['frontL','sideR']},
    {angle:43,name:'Анфас',members:['frontL','frontR']}
  ])
  const gesture=addBone(pr,'gesture','Жест кисти',null,52,431,32)
  gesture.limits=[0,60]
  setSmart(pr,gesture,{variants:[{angle:0,name:'Кулак',members:['fist']},{angle:30,name:'Ладонь',members:['palm']}]})
  // Два шага, остановка, взгляд на зрителя, поворот плеч и переступание. Выход снова в бег.
  const run=pr.clips.find(c=>c.id==='run'),clip={id:'turn',name:'Поворот',frames:84,fps:24,tracks:{},blinks:[24,60]}
  pr.clips.push(clip)
  const key=(id,f,...args)=>setKey(clip,id,f,get(id).base.map((x,i)=>args[i]??x))
  const keys=(id,...rows)=>rows.forEach(args=>key(id,...args))
  for(const id of Object.keys(run.tracks)){
    for(const k of run.tracks[id])setKey(clip,id,k.f,k.v)
    setKey(clip,id,12,sample(run.tracks[id],0,12,get(id).base))
    for(const k of run.tracks[id])if(k.f>=6)setKey(clip,id,k.f+72,k.v)
  }
  keys('body',[14,-21,-125,13],[17,-13,-144,5],[20,-10,-135,-5],[23,-11,-142,-3],[27,-12,-146,-1],
    [32,-14,-138,-3],[38,-13,-143,0],[43,-13,-148,-1],[53,-13,-142,-1],[59,-12,-144,1],[65,-14,-139,-1],[70,-16,-144,5],[74,-22,-129,12],[77,-29,-145,14])
  keys('head',[15,8,-156,-7],[18,10,-163,-1],[21,7,-159,3],[25,2,-162,-4],[29,5,-164,-6],[35,4,-160,-2],
    [42,4,-164,-3],[48,5,-163,2],[54,6,-162,3],[60,4,-162,-2],[66,6,-160,-7],[73,5,-157,-8],[77,5,-164,-10])
  keys('face',[16,0,0,0,1,1,1,6,.4],[20,0,0,0,1,1,1,-9,0],[26,0,0,0,1,1,1,-5,.2],
    [31,0,0,0,1,1,1,1,.7],[39,0,0,0,1,1,1,0,.45],[48,0,0,0,1,1,1,0,1],[55,0,0,0,1,1,1,0,.9],[59,0,0,0,1,1,1,9,.4],[71,0,0,0,1,1,1,6,.6])
  keys('footL',[14,-9,-24,0],[17,-42,-34,11],[21,-49,-24,0],[27,-49,-24,0],
    [31,-44,-34,7],[34,-43,-24,0],[63,-43,-24,0],[66,-46,-34,10],[69,-50,-24,0],[74,-55,-24,0],[77,-121,-91,47])
  keys('footR',[14,-85,-91,64],[17,12,-44,-11],[19,24,-24,0],[33,24,-24,0],
    [35,20,-33,-8],[38,16,-24,0],[65,16,-24,0],[69,20,-40,-15],[71,24,-24,0],[74,-3,-51,10],[77,52,-52,-17])
  keys('handL',[15,-56,25,-16],[18,7,4,-41],[21,-34,23,-23],[25,-73,7,1],[32,-66,17,-6],[36,-75,11,-14],
    [40,-91,-9,-16],[44,-117,-37,-32],[48,-97,-48,13],[52,-118,-40,-36],[56,-95,-42,16],[61,-83,2,-13],[68,-66,15,-9],[73,-100,-8,33],[77,14,-33,-58])
  keys('handR',[15,69,14,7],[18,38,20,1],[23,81,8,-1],[28,103,-28,4],[32,107,-36,3],[37,99,-24,-2],[44,110,-32,3],
    [51,104,-39,3],[58,100,-24,4],[64,103,-32,4],[71,114,-47,12],[76,54,11,6])
  const tilt=(id,...rows)=>rows.forEach(([f,r,d])=>key(id,f,null,null,r,null,null,d))
  tilt('antenna',[14,-67],[19,-15],[24,-52],[29,-16],[33,-42],[42,-20],[50,-37],[56,-25],[62,-47],[66,-23],[70,-30],[74,-68],[77,-42])
  tilt('duster',[15,49],[20,65],[25,48],[30,32],[36,45],[42,40],[47,32],[54,41],[61,44],[68,29],[73,21],[77,51])
  tilt('skirt',[14,-9],[19,6],[23,-1],[28,-6],[32,2],[37,-4],[44,-3],[52,-1],[60,-4],[66,1],[71,-3],[74,-12],[77,0])
  tilt('bow',[14,6,15],[19,-12,-10],[24,4,3],[29,-3,-10],[38,1,6],[47,6,1],[54,0,-3],[60,2,4],[68,5,8],[74,13,17],[77,5,13])
  const turn=(id,start,end,back,stop)=>{
    for(const [f,r] of [[0,0],[start,0],[end,60],[back,60],[stop,0]])key(id,f,null,null,r)
  }
  turn('turnHead',20,29,57,67);turn('turnBody',23,34,60,70);turn('turnHips',26,39,63,73)
  for(const [f,r] of [[0,0],[41,60],[59,0]])setKey(clip,'gesture',f,atRest(52,431,r),'hold')
  tilt('fingers',[37,0],[43,-5],[47,-10],[51,9],[55,-6],[59,0])
  setCloth(clip,'skirt',{inertia:70,delay:98,wave:23,cycles:3})
  return pr
}

const bitmaps=new Map()
function surface(width,height) {
  const cv=document.createElement('canvas')
  cv.width=width;cv.height=height
  return cv
}
function newImage(id,name,src,width,height,pw,ph) {
  const s=Math.min(1,pw*.87/width,ph*.87/height)
  return {id,name,kind:'image',src,width,height,base:atRest(pw/2,ph/2,0,s),pivot:[width/2,height/2],
    parent:null,pins:[],density:16,falloff:.5,rigid:false}
}
// Числитель — сумма локальных смещений, знаменатель добавляет мягкую опору вдали от точек.
function warp(x,y,layer,v) {
  const pins=layer.pins
  let sum=0,dx=0,dy=0,cx=0,cy=0,dot=0,cross=0
  for(let i=0;i<pins.length;i++) {
    const px=pins[i].x-x,py=pins[i].y-y,rx=v[5+i*2],ry=v[6+i*2]
    const d=px*px+py*py
    if(d<1e-9)return [x+rx,y+ry]
    const w=1/d
    sum+=w;dx+=w*rx;dy+=w*ry
    if(layer.rigid) {
      cx+=w*px;cy+=w*py
      dot+=w*(px*(px+rx)+py*(py+ry))
      cross+=w*(px*ry-py*rx)
    }
  }
  if(layer.rigid&&sum>0&&pins.length>1) {
    dot-=(cx*(cx+dx)+cy*(cy+dy))/sum
    cross-=(cx*dy-cy*dx)/sum
    const length=Math.hypot(dot,cross)
    if(length>1e-9) {
      dx+=cx-(dot*cx-cross*cy)/length
      dy+=cy-(cross*cx+dot*cy)/length
    }
  }
  const influence=layer.falloff*Math.max(layer.width,layer.height)
  return [x+dx/(sum+1/(influence*influence)),y+dy/(sum+1/(influence*influence))]
}
function meshGrid(l) {
  const {width:w,height:h,pins,density}=l
  function axis(len,dim) {
    const count=Math.max(2,Math.ceil(density*len/Math.max(w,h)))
    const lines=[0,len,...pins.map(p=>p[dim])]
    for(let i=1;i<count;i++)if(!lines.some(p=>Math.abs(p-i*len/count)<len/count*.18))lines.push(i*len/count)
    return [...new Set(lines)].sort((a,b)=>a-b)
  }
  return {xs:axis(w,'x'),ys:axis(h,'y')}
}
function meshAt(n) {
  if(n.mesh)return n.mesh
  const {layer:l,v}=n,{xs,ys}=meshGrid(l),cols=xs.length
  const vertices=[],triangles=[]
  for(let j=0;j<ys.length;j++)for(let i=0;i<cols;i++) {
    const u=xs[i],t=ys[j],[x,y]=warp(u,t,l,v)
    const k=vertices.length
    if(n.deform){
      const [dx,dy]=n.deform(u,t)
      vertices.push({x:x+dx,y:y+dy,u,t})
    }else vertices.push({x,y,u,t})
    if(n.skin){
      const pt=vertices[k],q=n.skin(pt.x,pt.y,u,t)
      pt.x=q[0];pt.y=q[1]
    }
    if(i&&j) {
      const a=vertices[k-cols-1],b=vertices[k-cols],c=vertices[k-1],d=vertices[k]
      if((i+j)%2)triangles.push([a,b,c],[c,b,d])
      else triangles.push([a,b,d],[a,d,c])
    }
  }
  return n.mesh={vertices,triangles,xs,ys}
}
function folded([a,b,c]) {
  return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)<=0
}
function meshSource(n,x,y) {
  if(!n.skin&&!n.deform&&!n.layer.pins.length)return [x,y]
  for(const [a,b,c] of meshAt(n).triangles) {
    const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y,det=bx*cy-by*cx
    if(Math.abs(det)<1e-7)continue
    const p=((x-a.x)*cy-(y-a.y)*cx)/det,q=(bx*(y-a.y)-by*(x-a.x))/det
    if(p>=-1e-6&&q>=-1e-6&&p+q<=1.000001)
      return [a.u+p*(b.u-a.u)+q*(c.u-a.u),a.t+p*(b.t-a.t)+q*(c.t-a.t)]
  }
  return null
}
function layerValues(pr,l) {
  return [l.base,...pr.clips.flatMap(c=>(c.tracks[l.id]||[]).map(k=>k.v))]
}
function addPin(pr,l,x,y) {
  for(const v of layerValues(pr,l)) {
    const [X,Y]=warp(x,y,l,v)
    v.push(X-x,Y-y)
  }
  l.pins.push({x,y})
}
function removePin(pr,l,i) {
  for(const v of layerValues(pr,l))v.splice(5+i*2,2)
  for(const b of pr.bones)for(const p of b.smart?.poses||[]){
    const d=p.changes[l.id]
    if(d?.pins)d.pins=Object.fromEntries(Object.entries(d.pins).filter(([k])=>+k!==i).map(([k,xy])=>[+k>i?k-1:k,xy]))
  }
  l.pins.splice(i,1)
}
function changePivot(pr,l,x,y) {
  const dx=x-l.pivot[0],dy=y-l.pivot[1]
  for(const v of layerValues(pr,l)) {
    const [X,Y]=point(v,dx,dy);v[0]=X;v[1]=Y
  }
  for(const child of pr.layers)if(child.parent===l.id)
    for(const v of layerValues(pr,child)){v[0]-=dx;v[1]-=dy}
  l.pivot=[x,y]
}
function pixels(l) {
  const asset=bitmaps.get(l.src)
  if(!asset.pixels) {
    const c=surface(l.width,l.height).getContext('2d')
    c.drawImage(asset.img,0,0)
    asset.pixels=c.getImageData(0,0,l.width,l.height).data
  }
  return asset.pixels
}
let scratch
// Обратное отображение по треугольникам устраняет светлые швы на полупрозрачных краях.
function drawImageLayer(ctx,n) {
  const l=n.layer,w=l.width,h=l.height
  ctx.translate(-l.pivot[0],-l.pivot[1])
  if(!n.skin&&!n.deform&&!n.v.slice(5).some(x=>Math.abs(x)>.0001)) {
    ctx.drawImage(bitmaps.get(l.src).img,0,0)
    return
  }
  const {vertices,triangles}=meshAt(n)
  const X=vertices.map(v=>v.x),Y=vertices.map(v=>v.y)
  const x0=Math.floor(Math.min(...X)),y0=Math.floor(Math.min(...Y))
  const width=Math.ceil(Math.max(...X))-x0,height=Math.ceil(Math.max(...Y))-y0
  if(width<1||height<1)return
  const m=ctx.getTransform()
  const scale=Math.min(Math.max(.01,Math.hypot(m.a,m.b)),2,4096/width,4096/height,Math.sqrt(4500000/(width*height)))
  const W=Math.ceil(width*scale),H=Math.ceil(height*scale)
  scratch??=surface(1,1)
  if(scratch.width!==W)scratch.width=W
  if(scratch.height!==H)scratch.height=H
  const gc=scratch.getContext('2d'),img=gc.createImageData(W,H),src=pixels(l),dst=img.data
  for(const [a,b,c] of triangles) {
    const ax=(a.x-x0)*scale,ay=(a.y-y0)*scale,bx=(b.x-a.x)*scale,by=(b.y-a.y)*scale,cx=(c.x-a.x)*scale,cy=(c.y-a.y)*scale
    const det=bx*cy-by*cx
    if(Math.abs(det)<1e-8)continue
    const xa=Math.max(0,Math.floor(ax+Math.min(0,bx,cx))),xb=Math.min(W,Math.ceil(ax+Math.max(0,bx,cx)))
    const ya=Math.max(0,Math.floor(ay+Math.min(0,by,cy))),yb=Math.min(H,Math.ceil(ay+Math.max(0,by,cy)))
    for(let y=ya;y<yb;y++)for(let x=xa;x<xb;x++) {
      const px=x+.5-ax,py=y+.5-ay,p=(px*cy-py*cx)/det,q=(bx*py-by*px)/det
      if(p<-.000001||q<-.000001||p+q>1.000001)continue
      const sx=clamp(a.u+p*(b.u-a.u)+q*(c.u-a.u)-.5,0,w-1),sy=clamp(a.t+p*(b.t-a.t)+q*(c.t-a.t)-.5,0,h-1)
      const i=sx|0,j=sy|0,u=sx-i,v=sy-j,off=(y*W+x)*4
      const A=(j*w+i)*4,B=A+(i<w-1?4:0),C=A+(j<h-1?w*4:0),D=B+C-A
      const wa=(1-u)*(1-v)*src[A+3],wb=u*(1-v)*src[B+3],wc=(1-u)*v*src[C+3],wd=u*v*src[D+3]
      const alpha=wa+wb+wc+wd
      if(alpha<.5)continue
      dst[off+3]=alpha
      for(let k=0;k<3;k++)dst[off+k]=(wa*src[A+k]+wb*src[B+k]+wc*src[C+k]+wd*src[D+k])/alpha
    }
  }
  gc.putImageData(img,0,0)
  ctx.drawImage(scratch,x0,y0,W/scale,H/scale)
}

// Для каждого ряда берём прошлые позы всей цепочки. Перемотка не требует накопленного состояния.
const defaultCloth={edge:'top',inertia:65,delay:90,wave:28,cycles:1,enabled:true}
const canMesh=l=>l?.kind==='image'||l?.id==='skirt'
function skirtMesh() {
  return {width:168,height:84,pivot:[88,9],pins:[],density:12,falloff:.32,rigid:false}
}
function setCloth(c,id,settings) {
  const map=c.cloth??={}
  map[id]={...defaultCloth,...map[id],...settings}
}
function clothDeform(pr,n,nodes,c,f,cfg) {
  const l=n.layer, {edge,inertia,delay,wave,cycles}=cfg
  const side=edge==='left'||edge==='right',flip=edge==='right'||edge==='bottom'?-1:1
  const span=side?l.height:l.width,len=side?l.width:l.height
  const phase=2*Math.PI*cycles*mod(f,c.frames)/c.frames
  const strength=inertia*.01,flutter=wave*.00165*Math.min(len,span*1.35)
  const radius=Math.min(len,span)*.22
  const rows=new Map()
  function rawAt(node,t) {
    const part=node.layer
    if(part.kind==='bone'||node.goal||pr.bones?.some(b=>b.smart))return solveTransforms(pr,c,t)[part.id].raw
    const v=sample(c.tracks[part.id],t,c.frames,part.base)
    return part.parent?compose(rawAt(nodes[part.parent],t),v):v
  }
  function worldAt(node,t) {
    const v=rawAt(node,t)
    return node.folder?inFolder(worldAt(node.folder,t),node.folder.layer.base,v):v
  }
  function previous(dt) {
    const w=worldAt(n,f-dt)
    return [...local(n.world,w[0],w[1]),w[2]-n.world[2],w[3]/n.world[3]]
  }
  return (u,v)=>{
    const along=(side?u:v)/len,cross=(side?v:u)/span
    // Верхняя шестая часть остаётся на поясе. Неподвижные точки ограничивают автоматическое движение.
    const depth=clamp(((flip>0?along:1-along)*6-1)/5,0,1)
    if(!depth)return [0,0]
    let weight=depth**1.4
    for(const p of l.pins) {
      if(!p.fixed)continue
      const t=Math.min(1,Math.hypot(p.x-u,p.y-v)/radius)
      weight*=t*t*(3-2*t)
    }
    if(!weight)return [0,0]
    let row=rows.get(depth)
    if(!row){
      const lag=delay*.001*c.fps*(.32+.68*depth)
      row=[previous(lag),previous(lag*1.85)]
      rows.set(depth,row)
    }
    const x=u-l.pivot[0],y=v-l.pivot[1]
    const a=point(row[0],x,y),b=point(row[1],x,y)
    // Второй отсчёт даёт небольшой отскок, а ограничение удерживает край при резком скачке позы.
    const delta=i=>strength*(1.18*a[i]-.18*b[i]-(i?y:x))
    const drag=.27*len*Math.tanh(delta(side?1:0)/(.27*len))
    const lift=.14*len*Math.tanh(flip*delta(side?0:1)/(.36*len))
    const angle=phase+Math.PI*(cross*1.84-depth*.72)
    const curl=Math.sin(angle)+.22*Math.sin(2*angle-.6)
    const sway=.76*Math.sin(phase-depth*1.7)+.34*Math.sin(angle-.8)
    const dx=weight*(drag-lift*(cross-.5)*1.25+flutter*sway)
    const dy=weight*flip*(lift+flutter*.61*curl-.45*dx*dx/len)
    return side?[dy,dx]:[dx,dy]
  }
}
// Прямое отображение для контуров фартука по тем же треугольникам, что у растровых слоёв.
function skirtMap(n) {
  const {vertices,xs,ys}=meshAt(n),[px,py]=n.layer.pivot
  return (x,y)=>{
    const u=clamp(x+px,0,n.layer.width),v=clamp(y+py,0,n.layer.height)
    const i=Math.max(1,xs.findIndex(a=>a>=u)),j=Math.max(1,ys.findIndex(a=>a>=v))
    const p=(u-xs[i-1])/(xs[i]-xs[i-1]),q=(v-ys[j-1])/(ys[j]-ys[j-1])
    const k=j*xs.length+i,a=vertices[k-xs.length-1],b=vertices[k-xs.length],c=vertices[k-1],d=vertices[k]
    const t=(i+j)%2?Math.max(0,p+q-1):Math.min(p,q)
    const mix=key=>(1-p-q+t)*a[key]+(p-t)*b[key]+(q-t)*c[key]+t*d[key]
    return [mix('x')-px,mix('y')-py]
  }
}

// У мягкого рисунка уже есть кости с весами. Ему нужна отдельная опора только для дочерних деталей.
function nativeBones(pr) {
  const parents=new Set(pr.layers.map(l=>l.parent))
  return controls(pr).filter(l=>l.kind!=='folder'&&l.kind!=='target'&&(!l.skin||parents.has(l.id)))
}
// Атласы не участвуют в экспорте рига. На каждый рисунок приходится одна текстура.
async function rigFiles(pr,ids,scale=1,step=()=>{},format='godot') {
  const blender=format==='blender',parts=[]
  const examples={"project.godot":"config_version=5\n\n[application]\nconfig/name=\"Spool · 2D\"\nrun/main_scene=\"res://demo.tscn\"\nconfig/features=PackedStringArray(\"4.3\", \"GL Compatibility\")\n\n[display]\nwindow/size/viewport_width=1040\nwindow/size/viewport_height=656\nwindow/stretch/mode=\"canvas_items\"\nwindow/stretch/aspect=\"keep\"\n\n[rendering]\nrenderer/rendering_method=\"gl_compatibility\"\nrenderer/rendering_method.mobile=\"gl_compatibility\"\nenvironment/defaults/default_clear_color=Color(0.95, 0.937, 0.91, 1)\n","demo.gd":"extends Node2D\n\nconst PANEL := Color(\"212229\")\nconst INK := Color(\"f1f1f6\")\nconst MUTED := Color(\"b3b4c3\")\nconst ACCENT := Color(\"c3b2ff\")\nconst PAPER := Color(\"f3eee4\")\nconst DARK := Color(\"302e3a\")\n\n@onready var hero = $Character\n@onready var player: AnimationPlayer = $Character/AnimationPlayer\nvar ids: Array\nvar controls: Array[Button] = []\nvar all_parts: Array[TreeItem] = []\nvar clips: OptionButton\nvar parts: Tree\nvar scrub: HSlider\nvar play_button: Button\nvar frame_text: Label\nvar timing: Label\nvar rig_button: Button\nvar speed_button: Button\nvar reset_button: Button\nvar info: Label\nvar overlay: Node2D\nvar dragging := \"\"\nvar selected_clip := 0\nvar dials: OptionButton\nvar dial: HSlider\nvar state: Label\nvar chosen := \"\"\nvar frames := 1\nvar step := 1.0 / 24.0\n\nfunc box(color: Color, radius: int = 6) -> StyleBoxFlat:\n\tvar style := StyleBoxFlat.new()\n\tstyle.bg_color = color\n\tstyle.set_corner_radius_all(radius)\n\tstyle.content_margin_left = 7\n\tstyle.content_margin_right = 7\n\treturn style\n\nfunc place(ctrl: Control, x: int, y: int, w: int, h: int) -> void:\n\tadd_child(ctrl)\n\tctrl.position = Vector2(x, y)\n\tctrl.size = Vector2(w, h)\n\nfunc label(text: String, x: int, y: int, w: int, size_px: int, color: Color) -> Label:\n\tvar node := Label.new()\n\tnode.text = text\n\tnode.vertical_alignment = VERTICAL_ALIGNMENT_CENTER\n\tnode.clip_text = true\n\tnode.add_theme_font_size_override(\"font_size\", size_px)\n\tnode.add_theme_color_override(\"font_color\", color)\n\tplace(node, x, y, w, size_px+12)\n\treturn node\n\nfunc button(text: String, x: int, y: int, w: int, action: Callable) -> Button:\n\tvar b := Button.new()\n\tb.text = text\n\tb.clip_text = true\n\tb.add_theme_font_size_override(\"font_size\", 14)\n\tb.add_theme_color_override(\"font_color\", INK)\n\tb.add_theme_color_override(\"font_disabled_color\", Color(\"756f79\"))\n\tb.add_theme_stylebox_override(\"disabled\", box(Color(\"dfd9d1\")))\n\tb.add_theme_color_override(\"font_pressed_color\", DARK)\n\tb.add_theme_color_override(\"font_hover_pressed_color\", DARK)\n\tb.add_theme_stylebox_override(\"normal\", box(Color(\"343440\")))\n\tb.add_theme_stylebox_override(\"hover\", box(Color(\"484858\")))\n\tb.add_theme_stylebox_override(\"pressed\", box(ACCENT))\n\tb.add_theme_stylebox_override(\"hover_pressed\", box(ACCENT))\n\tb.pressed.connect(action)\n\tplace(b, x, y, w, 36)\n\treturn b\n\nfunc _ready() -> void:\n\tvar dims: Vector2 = hero.get_meta(\"spool_size\")\n\tvar origin: Vector2 = hero.get_meta(\"spool_origin\")\n\tvar ratio := minf(610.0/dims.x, 528.0/dims.y)\n\thero.scale = Vector2.ONE * ratio\n\thero.position = Vector2(342, 310) + (origin - dims * 0.5) * ratio\n\toverlay = Node2D.new()\n\tadd_child(overlay)\n\toverlay.draw.connect(draw_rig)\n\tvar names: Dictionary = hero.get_meta(\"spool_clips\")\n\tids = names.keys()\n\tlabel(\"Spool\", 65, 12, 78, 21, DARK)\n\tlabel(\"Godot 4\", 142, 17, 100, 14, Color(\"736c76\"))\n\tvar title := label(str(hero.get_meta(\"spool_name\")), 710, 18, 194, 27, INK)\n\tvar font := title.get_theme_font(\"font\")\n\tvar px := 27\n\twhile px>16 and font.get_string_size(title.text,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x>title.size.x:\n\t\tpx -= 1\n\ttitle.add_theme_font_size_override(\"font_size\",px)\n\ttitle.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS\n\ttitle.mouse_filter = Control.MOUSE_FILTER_STOP\n\ttitle.tooltip_text = title.text\n\trig_button = button(\"Кости\", 441, 13, 88, toggle_rig)\n\trig_button.toggle_mode = true\n\trig_button.tooltip_text = \"B · Показать скелет и цели IK\"\n\treset_button = button(\"Сброс IK\",538,13,113,reset_ik)\n\treset_button.disabled = true\n\treset_button.visible = not hero.targets.is_empty()\n\tif hero.controls.has(\"body\"):\n\t\tspeed_button = button(\"По скорости\",294,13,138,toggle_speed)\n\t\tspeed_button.toggle_mode = true\n\t\tspeed_button.tooltip_text = \"Процедурная походка без ключей. Внизу регулируется скорость.\"\n\tinfo = label(\"\",30,550,624,13,Color(\"625975\"))\n\tinfo.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER\n\ttiming = label(\"\", 904, 24, 110, 14, MUTED)\n\ttiming.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT\n\tif ids.size() <= 3:\n\t\tvar width := floori(312.0/ids.size())\n\t\tfor i in ids.size():\n\t\t\tvar b := button(str(names[ids[i]]), 710+i*width, 74, width-7, select_clip.bind(i))\n\t\t\tb.toggle_mode = true\n\t\t\tb.tooltip_text = str(i+1)+\" · \"+str(names[ids[i]])\n\t\t\tcontrols.append(b)\n\telse:\n\t\tclips = OptionButton.new()\n\t\tfor i in ids.size():\n\t\t\tclips.add_item(str(names[ids[i]]))\n\t\tclips.item_selected.connect(select_clip)\n\t\tplace(clips, 710, 74, 304, 36)\n\tvar shift := 0\n\tif not hero.rules.is_empty():\n\t\tdials = OptionButton.new()\n\t\tfor rule in hero.rules:\n\t\t\tdials.add_item(hero.controls[rule.id].name)\n\t\tplace(dials, 710, 125, 192, 34)\n\t\tdials.item_selected.connect(select_dial)\n\t\tbutton(\"Сброс\", 912, 125, 102, reset_dials)\n\t\tdial = HSlider.new()\n\t\tdial.step = 0.1\n\t\tdial.value_changed.connect(change_angle)\n\t\tplace(dial, 710, 164, 172, 34)\n\t\tstate = label(\"\", 886, 168, 128, 13, ACCENT)\n\t\tstate.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT\n\t\tselect_dial(0)\n\t\tshift = 78\n\tlabel(\"Слои\", 710, 137+shift, 130, 19, INK)\n\tbutton(\"Показать все\", 887, 134+shift, 127, show_all)\n\tparts = Tree.new()\n\tparts.hide_root = true\n\tparts.add_theme_stylebox_override(\"panel\", box(Color(\"1a1b21\"), 9))\n\tparts.add_theme_color_override(\"font_color\", Color(\"e9e8f3\"))\n\tparts.add_theme_constant_override(\"v_separation\", 4)\n\tparts.add_theme_constant_override(\"item_margin\", 19)\n\tparts.add_theme_font_size_override(\"font_size\", 14)\n\tplace(parts, 710, 184+shift, 304, 432-shift)\n\tpopulate(hero.get_node(\"Layers\"), parts.create_item())\n\tparts.item_edited.connect(toggled)\n\tplay_button = button(\"Пауза\", 33, 588, 96, pause_or_play)\n\tframe_text = label(\"\", 523, 592, 128, 15, DARK)\n\tframe_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT\n\tscrub = HSlider.new()\n\tscrub.step = 1.0\n\tvar rail := box(Color(\"cec7bb\"), 3)\n\trail.content_margin_top = 3\n\trail.content_margin_bottom = 3\n\tvar fill := rail.duplicate() as StyleBoxFlat\n\tfill.bg_color = Color(\"8266cc\")\n\tscrub.add_theme_stylebox_override(\"slider\", rail)\n\tscrub.add_theme_stylebox_override(\"grabber_area\", fill)\n\tscrub.add_theme_stylebox_override(\"grabber_area_highlight\", fill)\n\tplace(scrub, 149, 588, 380, 36)\n\tscrub.value_changed.connect(scrub_to)\n\tlabel(\"1–9  Клип      Пробел  Пауза      B  Кости\", 711, 622, 305, 12, MUTED)\n\tselect_clip(maxi(0, ids.find(\"turn\" if ids.has(\"turn\") else \"idle\")))\n\tif all_parts.is_empty():\n\t\trig_button.set_pressed_no_signal(true)\n\t\ttoggle_rig()\n\tqueue_redraw()\n\nfunc populate(parent: Node, branch: TreeItem) -> void:\n\tvar front_first := parent.get_children()\n\tfront_first.reverse()\n\tfor n in front_first:\n\t\tif not n.has_meta(\"spool_id\"):\n\t\t\tcontinue\n\t\tvar row := parts.create_item(branch)\n\t\trow.set_cell_mode(0, TreeItem.CELL_MODE_CHECK)\n\t\trow.set_text(0, str(n.get_meta(\"spool_name\")))\n\t\trow.set_tooltip_text(0, str(n.get_path()))\n\t\trow.set_checked(0, n.visible)\n\t\trow.set_editable(0, true)\n\t\trow.set_metadata(0, n)\n\t\tif n.get_children().any(func(c): return c.has_meta(\"spool_id\")):\n\t\t\trow.set_custom_color(0, ACCENT)\n\t\tall_parts.append(row)\n\t\tpopulate(n, row)\n\nfunc toggled() -> void:\n\tvar row := parts.get_edited()\n\tif row:\n\t\trow.get_metadata(0).visible = row.is_checked(0)\n\nfunc show_all() -> void:\n\tfor row in all_parts:\n\t\trow.set_checked(0, true)\n\t\trow.get_metadata(0).visible = true\n\nfunc select_clip(index: int) -> void:\n\tif index < 0 or index >= ids.size():\n\t\treturn\n\tselected_clip = index\n\tif speed_button:\n\t\tspeed_button.set_pressed_no_signal(false)\n\tvar id := StringName(ids[index])\n\tvar anim := player.get_animation(id)\n\tstep = anim.step\n\tframes = roundi(anim.length/step)\n\tscrub.set_block_signals(true)\n\tscrub.max_value = frames-1\n\tscrub.step = 1.0\n\tscrub.set_block_signals(false)\n\tif clips:\n\t\tclips.select(index)\n\tfor i in controls.size():\n\t\tcontrols[i].set_pressed_no_signal(i == index)\n\thero.play(id)\n\tdescribe()\n\tplay_button.text = \"Пауза\"\n\ttiming.text = str(roundi(1.0/step))+\" кадр/с\"\n\tdisplay_frame()\n\nfunc scrub_to(value: float) -> void:\n\tif hero.use_velocity:\n\t\tvar was_playing: bool = hero.animate\n\t\thero.drive(value)\n\t\thero.animate = was_playing\n\t\tframe_text.text = \"%d пикс/с\" % roundi(value)\n\t\treturn\n\tplayer.pause()\n\tplayer.seek((value+0.01)*step, true)\n\tplay_button.text = \"Пуск\"\n\tdisplay_frame()\n\nfunc pause_or_play() -> void:\n\tif hero.use_velocity:\n\t\thero.animate = not hero.animate\n\t\tplay_button.text = \"Пауза\" if hero.animate else \"Пуск\"\n\t\treturn\n\tif player.is_playing():\n\t\tplayer.pause()\n\telse:\n\t\tplayer.play()\n\tplay_button.text = \"Пауза\" if player.is_playing() else \"Пуск\"\n\nfunc display_frame() -> void:\n\tvar current := clampi(floori(player.current_animation_position/step + 0.0001), 0, frames-1)\n\tscrub.set_value_no_signal(current)\n\tframe_text.text = \"%02d  /  %02d\" % [current+1, frames]\n\nfunc select_dial(index: int) -> void:\n\tchosen = hero.rules[index].id\n\tvar limits: Array = hero.controls[chosen].get(\"limits\", [-180,180])\n\tdial.set_block_signals(true)\n\tdial.min_value = limits[0]\n\tdial.max_value = limits[1]\n\tdial.set_block_signals(false)\n\nfunc change_angle(degrees: float) -> void:\n\thero.set_angle(chosen, degrees)\n\nfunc reset_dials() -> void:\n\tfor rule in hero.rules:\n\t\thero.release_angle(rule.id)\n\nfunc _process(_delta: float) -> void:\n\tif dial:\n\t\tvar a: float = hero.angles.get(chosen,0.0)\n\t\tdial.set_value_no_signal(a)\n\t\tstate.text = str(roundi(a))+\"°  \"+str(hero.variants.get(chosen,\"\"))\n\t\tif hero.angle_overrides.has(chosen):\n\t\t\tstate.text += \" •\"\n\tif rig_button.button_pressed:\n\t\toverlay.queue_redraw()\n\tif player.is_playing() and not hero.use_velocity:\n\t\tdisplay_frame()\n\nfunc _input(event: InputEvent) -> void:\n\tif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:\n\t\tif event.pressed and rig_button.button_pressed:\n\t\t\tfor id in hero.targets:\n\t\t\t\tif hero.inactive.has(id):\n\t\t\t\t\tcontinue\n\t\t\t\tif hero.targets[id].global_position.distance_to(event.position)<20:\n\t\t\t\t\tdragging = id\n\t\t\t\t\tget_viewport().set_input_as_handled()\n\t\t\t\t\treturn\n\t\telif not event.pressed:\n\t\t\tdragging = \"\"\n\tif event is InputEventMouseMotion and not dragging.is_empty():\n\t\thero.set_goal(dragging,hero.to_local(event.position.clamp(Vector2(16,65),Vector2(665,534))))\n\t\treset_button.disabled = false\n\t\tget_viewport().set_input_as_handled()\n\t\treturn\n\tif event is InputEventKey and event.pressed and not event.echo:\n\t\tif event.keycode == KEY_SPACE:\n\t\t\tpause_or_play()\n\t\telif event.keycode == KEY_B:\n\t\t\trig_button.button_pressed = not rig_button.button_pressed\n\t\t\ttoggle_rig()\n\t\telif event.keycode == KEY_ESCAPE:\n\t\t\treset_ik()\n\t\telif event.keycode >= KEY_1 and event.keycode <= KEY_9:\n\t\t\tselect_clip(event.keycode-KEY_1)\n\t\telse:\n\t\t\treturn\n\t\tget_viewport().set_input_as_handled()\n\nfunc describe() -> void:\n\tif rig_button.button_pressed and not hero.targets.is_empty():\n\t\tinfo.text = \"Потяните за оранжевую цель · Esc сбросит изменения\"\n\telif hero.use_velocity:\n\t\tinfo.text = \"Меняйте скорость ползунком · Шаг и наклон рассчитываются в движке\"\n\telse:\n\t\tinfo.text = \"\"\n\nfunc toggle_rig() -> void:\n\toverlay.visible = rig_button.button_pressed\n\toverlay.queue_redraw()\n\tdescribe()\n\nfunc reset_ik() -> void:\n\tdragging = \"\"\n\thero.goal_overrides.clear()\n\thero.refresh_pose()\n\treset_button.disabled = true\n\toverlay.queue_redraw()\n\nfunc toggle_speed() -> void:\n\tif not speed_button.button_pressed:\n\t\tselect_clip(selected_clip)\n\t\treturn\n\tfor b in controls:\n\t\tb.set_pressed_no_signal(false)\n\thero.drive(hero.speed)\n\thero.animate = true\n\tscrub.max_value = 1000.0\n\tscrub.step = 5.0\n\tscrub.set_value_no_signal(hero.speed)\n\tframe_text.text = \"%d пикс/с\" % roundi(hero.speed)\n\tplay_button.text = \"Пауза\"\n\ttiming.text = \"Скорость\"\n\tdescribe()\n\nfunc draw_rig() -> void:\n\tif not rig_button or not rig_button.button_pressed:\n\t\treturn\n\tfor id in hero.bones:\n\t\tif hero.inactive.has(id):\n\t\t\tcontinue\n\t\tvar b: Bone2D = hero.bones[id]\n\t\tvar p := b.global_position\n\t\tvar tip := b.to_global(Vector2.from_angle(b.get_bone_angle())*b.get_length())\n\t\tvar d := tip-p\n\t\tvar normal := d.orthogonal().normalized()*minf(6.0,d.length()*0.14)\n\t\tvar col := Color(\"79efd3\") if hero.controls[id].kind == \"bone\" else ACCENT\n\t\tvar pts := PackedVector2Array([p,p+d*0.24+normal,tip,p+d*0.24-normal])\n\t\toverlay.draw_colored_polygon(pts,Color(col,0.74))\n\t\tpts.append(p)\n\t\toverlay.draw_polyline(pts,DARK,2.2,true)\n\t\toverlay.draw_polyline(pts,col,1.0,true)\n\t\toverlay.draw_circle(p,4.7,DARK,true,-1,true)\n\t\toverlay.draw_circle(p,3.2,col,true,-1,true)\n\tfor id in hero.targets:\n\t\tif hero.inactive.has(id):\n\t\t\tcontinue\n\t\tvar pos: Vector2 = hero.targets[id].global_position\n\t\tvar color := Color(\"ff9764\") if not hero.goal_overrides.has(id) else Color(\"ffe28a\")\n\t\toverlay.draw_circle(pos,10,DARK,true,-1,true)\n\t\toverlay.draw_circle(pos,8,color,false,2,true)\n\t\toverlay.draw_line(pos+Vector2(-12,0),pos+Vector2(12,0),color,1.8,true)\n\t\toverlay.draw_line(pos+Vector2(0,-12),pos+Vector2(0,12),color,1.8,true)\n\nfunc _draw() -> void:\n\tdraw_rect(Rect2(0, 0, 684, 656), PAPER)\n\tdraw_rect(Rect2(684, 0, 356, 656), PANEL)\n\tfor x in range(18, 683, 22):\n\t\tfor y in range(60, 571, 22):\n\t\t\tdraw_circle(Vector2(x, y), 0.9, Color(\"dcd5c9\"), true, -1, true)\n\tfor i in 3:\n\t\tdraw_line(Vector2(32, 24+i*7), Vector2(53, 19+i*7), Color(\"8968cf\"), 5, true)\n\tvar y: float = hero.position.y+1\n\tdraw_line(Vector2(184,y), Vector2(500,y), Color(\"b0a597\"), 1.2, true)\n\tdraw_line(Vector2(283,y+5), Vector2(416,y+5), Color(\"d4caba\"), 1.0, true)\n","demo.tscn":"[gd_scene load_steps=3 format=3]\n\n[ext_resource type=\"Script\" path=\"res://demo.gd\" id=\"1\"]\n[ext_resource type=\"PackedScene\" path=\"res://spool/Character.tscn\" id=\"2\"]\n\n[node name=\"Demo\" type=\"Node2D\"]\nscript = ExtResource(\"1\")\n\n[node name=\"Character\" parent=\".\" instance=ExtResource(\"2\")]\nposition = Vector2(346, 512)\n","spool/SpoolRig.gd":"extends Node2D\n## Кости, цели IK и сетки одного персонажа. Все координаты API локальны для Character.\nconst Motion = preload(\"SpoolMotion.gd\")\nconst MeshPose = preload(\"SpoolMesh.gd\")\n\n@export_group(\"Procedural animation\")\n@export_range(0.35,1.65,0.01) var stride_scale := 1.0\n@export_range(0.0,1.7,0.01) var step_height := 1.0\n@export_range(0.0,1.7,0.01) var body_bounce := 1.0\n@export_range(-14.0,14.0,0.1) var look := 0.0\n@export_range(-1.0,1.0,0.01) var smile_offset := 0.0\n@export_range(0.0,1.5,0.01) var cloth_strength := 1.0\n@export_group(\"Playback\")\n@export var animate := true\n@export var use_velocity := false\n@export_range(0.0,1500.0,1.0) var speed := 240.0\n\n@onready var player: AnimationPlayer = $AnimationPlayer\n@onready var skeleton: Skeleton2D = $Skeleton2D\n@onready var origin: Vector2 = get_meta(\"spool_origin\")\n@onready var controls: Dictionary = get_meta(\"spool_controls\").duplicate(true)\n@onready var clips: Dictionary = get_meta(\"spool_motion\")\n@onready var rules: Array = get_meta(\"spool_smart\", [])\nvar variants := {}\nvar angles := {}\nvar inactive := {}\nvar _offsets := {}\nvar _turns := {}\nvar _sampling := false\n@onready var plan: Array = get_meta(\"spool_plan\")\nvar phase := 0.0:\n\tset(value):\n\t\tphase = value\n\t\tif _prepared and animate and not use_velocity:\n\t\t\trefresh_pose()\n\nvar bones := {}\nvar parts := {}\nvar targets := {}\nvar goal_overrides := {}\nvar angle_overrides := {}\nvar _prepared := false\nvar _shapes: Array = []\nvar _chains := {}\nvar _v := {}\nvar _world := {}\nvar _raw := {}\nvar _alpha := {}\nvar _opacity := {}\nvar _clip: Dictionary\nvar _frame := 0.0\nvar _elapsed := 0.0\nvar _cycle := 0.0\nvar _cloth_cycle := 0.0\nvar _blink_time := 0.0\nvar _phase_rate := 0.0\n\nfunc _ready() -> void:\n\tfor rule in rules:\n\t\tangles[rule.id] = controls[rule.id].base[2]\n\tfor i in skeleton.get_bone_count():\n\t\tvar b := skeleton.get_bone(i)\n\t\tbones[str(b.name)] = b\n\t\tif controls[str(b.name)].has(\"length\"):\n\t\t\tcontrols[str(b.name)].length = b.get_length()\n\tfor target in $Targets.get_children():\n\t\ttargets[str(target.name)] = target\n\tfor item in plan:\n\t\tif item is Array:\n\t\t\tfor id in item:\n\t\t\t\t_chains[id] = item\n\t_collect($Layers)\n\t_prepared = true\n\tif use_velocity or not animate:\n\t\tplayer.pause()\n\tif animate:\n\t\trefresh_pose()\n\nfunc _collect(parent: Node) -> void:\n\tfor child in parent.get_children():\n\t\tif child is Polygon2D and child.has_meta(\"spool_role\"):\n\t\t\t_shapes.append(MeshPose.new(child,str(parent.name)))\n\t\telif child.has_meta(\"spool_id\"):\n\t\t\tparts[str(child.name)] = child\n\t\t\t_collect(child)\n\n## Запустить авторскую анимацию. Кривая AnimationPlayer управляет временем, а не индексом картинки.\nfunc play(id: StringName) -> void:\n\tif not player.has_animation(id):\n\t\tpush_error(\"Неизвестная анимация: \"+str(id))\n\t\treturn\n\tanimate = true\n\tuse_velocity = false\n\tplayer.play(id)\n\tplayer.seek(0.0,true)\n\n## Вызывать при изменении скорости. Смена темпа не сбрасывает шаг.\nfunc drive(pixels_per_second: float) -> void:\n\tif not controls.has(\"body\") or not is_finite(pixels_per_second):\n\t\treturn\n\tif use_velocity and animate and speed == absf(pixels_per_second):\n\t\treturn\n\tif not use_velocity:\n\t\tplayer.pause()\n\t\t_cycle = phase\n\t\t_cloth_cycle = phase\n\tspeed = absf(pixels_per_second)\n\tuse_velocity = true\n\tanimate = true\n\trefresh_pose()\n\nfunc set_goal(id: String, local_position: Vector2) -> void:\n\tif not targets.has(id) or not local_position.is_finite():\n\t\treturn\n\tgoal_overrides[id] = local_position\n\trefresh_pose()\n\nfunc release_goal(id: String) -> void:\n\tgoal_overrides.erase(id)\n\trefresh_pose()\n\nfunc set_ik(lower: String, weight: float, bend: int = 0) -> void:\n\tif not controls.has(lower) or not controls[lower].has(\"ik\"):\n\t\treturn\n\tvar ik: Dictionary = controls[lower].ik\n\ttargets[ik.target].influence = clampf(weight,0.0,1.0)\n\tif bend != 0:\n\t\ttargets[ik.target].bend = signi(bend)\n\trefresh_pose()\n\nfunc _stop_turn(id: String) -> void:\n\tif _turns.has(id):\n\t\t_turns[id].kill()\n\t\t_turns.erase(id)\n\n## Мягко довести управляющую кость до указанного угла поверх текущего клипа или походки.\nfunc turn_to(id: String, degrees: float, seconds := 0.25) -> void:\n\tif not bones.has(id) or not is_finite(degrees) or not is_finite(seconds):\n\t\treturn\n\tif seconds <= 0.0:\n\t\tset_angle(id, degrees)\n\t\treturn\n\t_stop_turn(id)\n\tvar initial := float(angles.get(id, _v[id][2]))\n\tvar tween := create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)\n\t_turns[id] = tween\n\ttween.tween_method(_turn_frame.bind(id), initial, degrees, seconds)\n\ttween.finished.connect(func(): _turns.erase(id))\n\nfunc _turn_frame(value: float, id: String) -> void:\n\tangle_overrides[id] = value\n\trefresh_pose()\n\nfunc select_variant(id: String, title: String) -> bool:\n\tfor rule in rules:\n\t\tif rule.id == id:\n\t\t\tfor option in rule.variants:\n\t\t\t\tif option.name == title:\n\t\t\t\t\tset_angle(id, option.angle)\n\t\t\t\t\treturn true\n\treturn false\n\nfunc set_angle(id: String, degrees: float) -> void:\n\tif bones.has(id) and is_finite(degrees):\n\t\t_stop_turn(id)\n\t\tangle_overrides[id] = degrees\n\t\trefresh_pose()\n\nfunc release_angle(id: String) -> void:\n\t_stop_turn(id)\n\tangle_overrides.erase(id)\n\trefresh_pose()\n\nfunc blink() -> void:\n\t_blink_time = 0.16\n\trefresh_pose()\n\nfunc _process(delta: float) -> void:\n\tif not animate:\n\t\treturn\n\tif use_velocity and controls.has(\"body\"):\n\t\tvar cycle_distance := lerpf(200.0,398.0,smoothstep(265.0,760.0,speed))*maxf(0.01,stride_scale)\n\t\t# Ниже порога уменьшается длина шага. Частота сохраняется до остановки.\n\t\t_phase_rate = maxf(speed,Motion.SLOW_WALK)/cycle_distance if speed>0.0 else 0.0\n\t\t_elapsed += delta\n\t\t_cycle = fposmod(_cycle + _phase_rate*delta,1.0)\n\t\tvar cloth_rate := lerpf(0.4,_phase_rate,minf(1.0,speed/Motion.SLOW_WALK))\n\t\t_cloth_cycle = fposmod(_cloth_cycle+cloth_rate*delta,1.0)\n\tif _blink_time > 0.0:\n\t\t_blink_time = maxf(0.0,_blink_time-delta)\n\t\trefresh_pose()\n\telif use_velocity:\n\t\trefresh_pose()\n\nfunc _sample(id: String, offset: float) -> Array:\n\tvar b: Dictionary = controls[id]\n\tvar v: Array\n\tif use_velocity and (b.kind in [\"ink\",\"group\"] or angles.has(id)) and controls.has(\"body\"):\n\t\tv = Motion.locomotion(id,b.base,_cycle-offset*_phase_rate,_elapsed-offset,speed,stride_scale,step_height,body_bounce)\n\telse:\n\t\tv = Motion.sample(_clip.tracks.get(id,[]),b.base,_frame-offset*_clip.fps,_clip.frames)\n\tif angle_overrides.has(id):\n\t\tv[2] = angle_overrides[id]\n\treturn v\n\nfunc _values(id: String, offset: float = 0.0) -> Array:\n\tvar v := _sample(id, offset)\n\tif rules.is_empty() or _sampling:\n\t\treturn v\n\tif not _offsets.has(offset):\n\t\t_corrections(offset)\n\tvar d: Array = _offsets[offset].get(id, [])\n\tif d.is_empty():\n\t\treturn v\n\tfor i in v.size():\n\t\tv[i] = float(v[i]) + d[i]\n\tv[3] = clampf(v[3], 0.0001, 100.0)\n\tv[4] = clampf(v[4], 0.0, 1.0)\n\tif id == \"face\":\n\t\tv[5] = clampf(v[5], 0.0, 1.0)\n\t\tv[6] = clampf(v[6], -14.0, 14.0)\n\t\tv[7] = clampf(v[7], 0.0, 1.0)\n\treturn v\n\nfunc _add_pose(changes: Dictionary, pose: Dictionary, weight: float) -> void:\n\tfor id in pose.changes:\n\t\tvar delta: Array = pose.changes[id]\n\t\tif not changes.has(id):\n\t\t\tvar row := []\n\t\t\trow.resize(delta.size())\n\t\t\trow.fill(0.0)\n\t\t\tchanges[id] = row\n\t\tvar v: Array = changes[id]\n\t\tfor i in delta.size():\n\t\t\tv[i] += weight * float(delta[i])\n\n# Для локтя берём угол после IK без поправок. Повторная оценка исключает обратную связь.\nfunc _corrections(offset: float) -> void:\n\t_sampling = true\n\tvar changes := {}\n\tfor rule in rules:\n\t\tvar id: String = rule.id\n\t\tvar b: Dictionary = controls[id]\n\t\tvar a := Motion.limit_angle(b, _sample(id, offset)[2])\n\t\tif rule.ik:\n\t\t\tvar r := earlier(id, offset).get_rotation()\n\t\t\tif b.parent != null:\n\t\t\t\tr -= earlier(b.parent, offset).get_rotation()\n\t\t\ta += Motion.turn(rad_to_deg(r) - a)\n\t\tif offset == 0.0:\n\t\t\tangles[id] = a\n\t\t\tif not rule.variants.is_empty():\n\t\t\t\tvar active: Dictionary = rule.variants[0]\n\t\t\t\tfor v in rule.variants:\n\t\t\t\t\tif float(v.angle) <= a + 0.00001:\n\t\t\t\t\t\tactive = v\n\t\t\t\tvariants[id] = active.name\n\t\t\t\tfor v in rule.variants:\n\t\t\t\t\tfor item in v.members:\n\t\t\t\t\t\tif not active.members.has(item):\n\t\t\t\t\t\t\tinactive[item] = true\n\t\tvar poses: Array = rule.poses\n\t\tif poses.is_empty():\n\t\t\tcontinue\n\t\tvar lo: Dictionary = poses[0]\n\t\tvar hi: Dictionary = poses[-1]\n\t\tfor p in poses:\n\t\t\tif float(p.angle) <= a:\n\t\t\t\tlo = p\n\t\t\tif float(p.angle) >= a:\n\t\t\t\thi = p\n\t\t\t\tbreak\n\t\tif lo.angle == hi.angle:\n\t\t\t_add_pose(changes, lo, 1.0)\n\t\telse:\n\t\t\tvar weight := inverse_lerp(float(lo.angle), float(hi.angle), a)\n\t\t\t_add_pose(changes, lo, 1.0-weight)\n\t\t\t_add_pose(changes, hi, weight)\n\t_offsets[offset] = changes\n\t_sampling = false\n\nfunc refresh_pose() -> void:\n\tif not _prepared:\n\t\treturn\n\tvar id := str(player.assigned_animation)\n\tif use_velocity and controls.has(\"body\"):\n\t\tid = \"idle\" if speed<45.0 else (\"walk\" if speed<470.0 else \"run\")\n\t_clip = clips.get(id,clips.values()[0])\n\t_frame = (_cycle if use_velocity else phase)*_clip.frames\n\tif absf(_frame-roundf(_frame)) < 0.0001:\n\t\t_frame = roundf(_frame)\n\t_offsets.clear()\n\tinactive.clear()\n\tfor key in plan:\n\t\tif key is Array:\n\t\t\t_solve(key[0],key[1],key[2])\n\t\telse:\n\t\t\t_place(key)\n\tfor key in bones:\n\t\tvar b: Bone2D = bones[key]\n\t\tvar p := b.get_parent() as Bone2D\n\t\tvar basis: Transform2D = _world[str(p.name)] if p else Transform2D(0.0,origin)\n\t\tb.transform = basis.affine_inverse()*_world[key]\n\tfor key in parts:\n\t\tif controls[key].kind != \"folder\":\n\t\t\tvar part: Node2D = parts[key]\n\t\t\tvar a := float(_opacity[key])\n\t\t\tif key == \"face\" and _opacity.head>0.0:\n\t\t\t\ta /= float(_opacity.head)\n\t\t\tpart.modulate.a = clampf(a,0.0,1.0)\n\tif _v.has(\"face\"):\n\t\tvar face: Array = _v.face\n\t\tif not use_velocity:\n\t\t\tface[5] *= Motion.blink(_clip,_frame)\n\t\tif _blink_time > 0.0:\n\t\t\tface[5] *= smoothstep(0.025,0.075,absf(_blink_time-0.08))\n\t\tface[6] = clampf(face[6]+look,-14.0,14.0)\n\t\tface[7] = clampf(face[7]+smile_offset,0.0,1.0)\n\tfor shape in _shapes:\n\t\tshape.update(self)\n\nfunc _place(id: String) -> void:\n\tvar b: Dictionary = controls[id]\n\tvar v := _values(id)\n\t_v[id] = v\n\tvar t := Motion.transform_of(b,v)\n\tvar opacity := 0.0 if b.get(\"hidden\",false) or inactive.has(id) else float(v[4])\n\tif b.parent != null:\n\t\tif b.kind == \"bone\":\n\t\t\tt = _world[b.parent]*t\n\t\t\topacity *= _opacity[b.parent]\n\t\telse:\n\t\t\tt = _raw[b.parent]*t\n\t\t\topacity *= _alpha[b.parent]\n\t_raw[id] = t\n\t_alpha[id] = opacity\n\tif b.folder != null:\n\t\tvar pivot: Array = controls[b.folder].base\n\t\tt = _world[b.folder]*Transform2D(0.0,-Vector2(pivot[0],pivot[1]))*t\n\t\topacity *= _opacity[b.folder]\n\t_world[id] = t\n\t_opacity[id] = opacity\n\nfunc _goal(end: String, authored: Vector2) -> Vector2:\n\tif goal_overrides.has(end):\n\t\treturn origin+goal_overrides[end]\n\tvar marker = targets[end]\n\treturn origin+marker.position if marker.use_own_position else authored\n\nfunc _solve(first: String, last: String, end: String) -> void:\n\tvar marker = targets[end]\n\tvar ik: Dictionary = controls[last].ik\n\tik.weight = marker.influence\n\tik.bend = marker.bend\n\tik.stretch = marker.allow_stretch\n\tvar goal := _goal(end,_world[end].origin)\n\tif not marker.use_own_position:\n\t\tmarker.position = goal-origin\n\tvar pair := Motion.solve_ik(controls[first],controls[last],_v[first],_v[last],_world[first],goal)\n\t# Иллюстрации наследуют позу кости до группировки по слоям.\n\tfor i in 2:\n\t\tvar id := first if i==0 else last\n\t\t_world[id] = pair[i]\n\t\t_raw[id] = pair[i]\n\tvar solved: Transform2D = _world[end]\n\tsolved.origin = goal if controls[end].kind==\"target\" else pair[2]\n\tvar local: Transform2D = _raw[end]\n\t_raw[end] = local * (_world[end] as Transform2D).affine_inverse() * solved\n\t_world[end] = solved\n\nfunc earlier(id: String, seconds: float, with_folder := true, before_ik := false) -> Transform2D:\n\t# Для инерции рукава нужна прошлая поза уже согнутой руки.\n\tif not before_ik and _chains.has(id):\n\t\tvar chain: Array = _chains[id]\n\t\tvar a := earlier(chain[0],seconds,true,true)\n\t\tvar target := earlier(chain[2],seconds,true,true)\n\t\tvar pair := Motion.solve_ik(controls[chain[0]],controls[chain[1]],_values(chain[0],seconds),\n\t\t\t_values(chain[1],seconds),a,_goal(chain[2],target.origin))\n\t\tif id != chain[2]:\n\t\t\treturn pair[0] if id==chain[0] else pair[1]\n\t\tvar tip := target\n\t\ttip.origin = pair[2]\n\t\treturn tip if with_folder else earlier(id,seconds,false,true)*target.affine_inverse()*tip\n\tvar b: Dictionary = controls[id]\n\tvar t := Motion.transform_of(b,_values(id,seconds))\n\tif b.parent != null:\n\t\tt = earlier(b.parent,seconds,b.kind==\"bone\")*t\n\tif with_folder and b.folder != null:\n\t\tvar v: Array = controls[b.folder].base\n\t\tt = earlier(b.folder,seconds)*Transform2D(0.0,-Vector2(v[0],v[1]))*t\n\treturn t\n","spool/SpoolMotion.gd":"extends RefCounted\n\n# Параметры в файле Spool заданы в градусах и пикселях исходного холста.\nstatic func transform_of(b: Dictionary, v: Array) -> Transform2D:\n\treturn Transform2D(deg_to_rad(limit_angle(b,v[2])), Vector2.ONE * float(v[3]), 0, Vector2(v[0], v[1]))\n\nstatic func turn(angle: float) -> float:\n\treturn wrapf(angle, -180.0, 180.0)\n\nstatic func limit_angle(b: Dictionary, angle: float) -> float:\n\tif not b.has(\"limits\") or angle >= b.limits[0] and angle <= b.limits[1]:\n\t\treturn angle\n\tvar mid: float = (float(b.limits[0]) + b.limits[1])*0.5\n\treturn clampf(mid + turn(angle - mid), b.limits[0], b.limits[1])\n\nstatic func _slope(a: float, b: float) -> float:\n\treturn 0.0 if a*b <= 0.0 else 2.0*a*b/(a+b)\n\nstatic func sample(keys: Array, base: Array, f: float, count: int) -> Array:\n\tvar size := keys.size()\n\tif size == 0:\n\t\treturn base.duplicate()\n\tif size == 1:\n\t\treturn keys[0].v.duplicate()\n\tf = fposmod(f, count)\n\tvar lo := 0\n\tvar hi := size\n\twhile lo < hi:\n\t\tvar mid := (lo+hi) >> 1\n\t\tif keys[mid].f <= f:\n\t\t\tlo = mid+1\n\t\telse:\n\t\t\thi = mid\n\tvar idx := lo % size\n\tvar b: Dictionary = keys[idx-1]\n\tvar c: Dictionary = keys[idx]\n\tvar v: Array = b.v.duplicate()\n\tif b.ease == \"hold\" or is_equal_approx(float(b.f), f):\n\t\treturn v\n\tvar dt := posmod(c.f-b.f, count)\n\tvar t := fposmod(f-b.f, count)/dt\n\tif b.ease == \"linear\" or b.ease == \"ease\":\n\t\tvar u := t if b.ease == \"linear\" else t*t*(3.0-2.0*t)\n\t\tfor j in v.size():\n\t\t\tv[j] = lerpf(v[j], c.v[j], u)\n\t\treturn v\n\tvar a: Dictionary = keys[posmod(idx-2, size)]\n\tvar d: Dictionary = keys[(idx+1)%size]\n\tvar left := posmod(b.f-a.f, count)\n\tvar right := posmod(d.f-c.f, count)\n\tfor j in v.size():\n\t\tvar y: float = v[j]\n\t\tvar z: float = c.v[j]\n\t\tvar m := (z-y)/dt\n\t\tvar first := _slope((y-a.v[j])/left,m)*dt\n\t\tvar last := _slope(m,(d.v[j]-z)/right)*dt\n\t\tv[j] = y+(z-y)*t*t*(3.0-2.0*t)+t*(1.0-t)*((1.0-t)*first-t*last)\n\treturn v\n\nstatic func blink(clip: Dictionary, f: float) -> float:\n\tvar span := maxf(1.0,minf(clip.fps/24.0,clip.frames/5.0))\n\tvar openness := 1.0\n\tfor t in clip.blinks:\n\t\tvar dt := fposmod(f-t,clip.frames)\n\t\tif dt < span:\n\t\t\treturn 0.0\n\t\topenness = minf(openness, minf((dt-span)/(2.0*span),(clip.frames-dt)/span))\n\treturn clampf(openness,0.0,1.0)\n\n# Решение цепи из двух звеньев. Цель и конец могут расходиться при ограничении угла.\nstatic func solve_ik(top: Dictionary, bottom: Dictionary, va: Array, vb: Array, a: Transform2D, goal: Vector2) -> Array:\n\tvar cfg: Dictionary = bottom.ik\n\tvar weight := float(cfg.weight)\n\tvar delta := goal-a.origin\n\tvar distance := maxf(0.000001,delta.length())\n\tvar x := float(top.length)*a.x.length()\n\tvar y := float(bottom.length)*a.x.length()*float(vb[3])\n\tvar ratio := maxf(1.0,distance/(x+y)) if cfg.stretch else 1.0\n\tx *= ratio\n\ty *= ratio\n\tvar reach := maxf(0.000001, clampf(distance,absf(x-y),x+y))\n\tvar bend := float(cfg.bend)\n\tvar alpha := rad_to_deg(delta.angle()-bend*acos(clampf((x*x+reach*reach-y*y)/(2.0*x*reach),-1.0,1.0)))\n\tvar beta := rad_to_deg(bend*acos(clampf((reach*reach-x*x-y*y)/(2.0*x*y),-1.0,1.0)))\n\tvar parent_angle := rad_to_deg(a.get_rotation())-limit_angle(top,va[2])\n\tvar r := limit_angle(top,va[2]+weight*turn(alpha-parent_angle-va[2]))\n\tvar r2 := limit_angle(bottom,vb[2]+weight*turn(beta-vb[2]))\n\tvar factor := a.x.length()*lerpf(1.0,ratio,weight)\n\ta = Transform2D(deg_to_rad(r+parent_angle),Vector2.ONE*factor,0,a.origin)\n\tvar joint := Vector2(lerpf(vb[0],top.length,weight),vb[1]*(1.0-weight))\n\tvar b := a*Transform2D(deg_to_rad(r2),Vector2.ONE*float(vb[3]),0,joint)\n\treturn [a,b,b*Vector2(bottom.length,0)]\n\n# Непрерывный шаг. Пока подошва опирается на землю, её горизонтальная скорость\n# противоположна скорости персонажа. Время переноса зависит от скорости бега.\nconst SLOW_WALK := 90.0\n\nstatic func locomotion(id: String, base: Array, cycles: float, seconds: float, speed: float, stride: float, lift: float, bob: float) -> Array:\n\tvar v := base.duplicate()\n\tvar run := smoothstep(265.0,760.0,speed)\n\tvar moving := minf(1.0,speed/SLOW_WALK)\n\tvar phase := cycles*TAU\n\tvar swing := cos(phase)\n\tvar step_cycle := sin(2.0*phase-0.45)\n\tvar breath := sin(seconds*TAU/2.5)\n\tmatch id:\n\t\t\"body\":\n\t\t\tv[0] = -13.0+1.8*breath*(1.0-moving)-16.0*run\n\t\t\tv[1] = lerpf(-143.0-3.3*breath*bob,-136.0+lerpf(8.4,14.4,run)*step_cycle*bob,moving)\n\t\t\tv[2] = lerpf(-0.8+breath,4.8+11.0*run+1.7*step_cycle,moving)\n\t\t\"footL\", \"footR\":\n\t\t\tvar p := fposmod(cycles+(0.5 if id==\"footR\" else 0.0),1.0)\n\t\t\tvar duty := lerpf(0.5,0.255,run)\n\t\t\tvar travel := lerpf(200.0,398.0,run)*stride\n\t\t\tvar center := (-30.0 if id==\"footL\" else 0.0)-14.0*run\n\t\t\tvar swing_t := clampf((p-duty)/(1.0-duty),0.0,1.0)\n\t\t\tvar arc := sin(PI*swing_t)\n\t\t\tvar x := travel*(duty*0.5-p)\n\t\t\tif p > duty:\n\t\t\t\tvar u := smoothstep(0.0,1.0,swing_t)\n\t\t\t\tx = travel*(duty*0.5-p+u)\n\t\t\tv[0] = lerpf(v[0],center+x,moving)\n\t\t\tv[1] = -24.0-moving*lift*lerpf(43.0,88.0,run)*pow(maxf(arc,0.0),1.45)\n\t\t\tv[2] = moving*arc*(lerpf(8.0,22.0,run)+lerpf(45.0,85.0,run)*cos(PI*swing_t))\n\t\t\"head\":\n\t\t\tv[0] = 5.0+1.8*breath\n\t\t\tv[1] = -162.0+1.5*breath+moving*2.7*sin(phase*2.0-1.8)\n\t\t\tv[2] = -2.0-5.8*run+2.3*lerpf(breath,cos(phase*2.0-1.4),moving)\n\t\t\"handL\":\n\t\t\tv[0] = lerpf(-65.0+4.0*breath,-49.0-(60.0+9.0*run)*swing,moving)\n\t\t\tv[1] = lerpf(17.0+3.0*breath,21.0-(32.0+14.0*run)*swing*swing-(14.0-28.0*run)*swing-10.0*run,moving)\n\t\t\tv[2] = lerpf(-6.0+6.0*breath,(35.0+16.0*run)*swing-5.0-9.0*run,moving)\n\t\t\"handR\":\n\t\t\tv[0] = lerpf(101.0+4.0*breath,77.0-13.0*run+(33.0+17.0*run)*swing,moving)\n\t\t\tv[1] = lerpf(-29.0-7.0*breath,10.0-27.0*swing-(14.0+16.0*run)*swing*swing,moving)\n\t\t\tv[2] = 4.0+moving*(5.0*swing+run*5.0)\n\t\t\"duster\":\n\t\t\tv[2] = lerpf(40.0+4.0*breath,48.0-14.0*run-15.0*cos(phase-0.34),moving)\n\t\t\"antenna\":\n\t\t\tv[2] = lerpf(-28.0-10.0*breath,-38.0-16.0*run+(13.0+5.0*run)*cos(2.0*phase-0.3),moving)\n\t\t\"skirt\":\n\t\t\tv[2] = lerpf(-2.0-2.8*breath,-2.0-2.0*run+(5.0+3.0*run)*cos(phase*2.0+0.42),moving)\n\t\t\"bow\":\n\t\t\tv[2] = lerpf(6.0*breath,4.0+10.0*cos(phase*2.0+1.4),moving)\n\t\t\tv[5] = lerpf(5.0*cos(seconds*2.5),9.0+5.0*run+9.0*cos(phase*2.0+2.7),moving)\n\t\t\"face\":\n\t\t\tvar t := fposmod(seconds+1.25,3.36)\n\t\t\tv[5] = smoothstep(0.02,0.11,absf(t-0.13))\n\t\t\tv[6] = lerpf(4.0*sin(1.65*seconds),2.0+2.0*run,moving)\n\t\t\tv[7] = lerpf(0.27+0.25*breath,0.65+0.33*run+0.18*step_cycle,moving)\n\treturn v\n","spool/SpoolMesh.gd":"extends RefCounted\n\n# Полигон хранит координаты исходной позы. Привязкой вершин занимается Skeleton2D.\nvar poly: Polygon2D\nvar layer: String\nvar role: String\nvar bind: Transform2D\nvar source: PackedVector2Array\nvar link: String\nvar length: float\nvar _previous: Transform2D\nvar _initialized := false\nvar _rows := {}\n\nfunc _init(node: Polygon2D, id: String) -> void:\n\tpoly = node\n\tlayer = id\n\trole = node.get_meta(\"spool_role\")\n\tbind = node.get_meta(\"spool_bind\")\n\tsource = node.get_meta(\"spool_source\")\n\tlink = node.get_meta(\"spool_link\",\"\")\n\tlength = node.get_meta(\"spool_length\",0.0)\n\nfunc update(rig) -> void:\n\tvar v: Array = rig._v[layer]\n\tvar t := Transform2D.IDENTITY\n\tvar visible := true\n\tmatch role:\n\t\t\"mesh\":\n\t\t\t_mesh(rig,v)\n\t\t\treturn\n\t\t\"armLink\", \"legLink\":\n\t\t\tvar bone: Transform2D = rig._world[link]\n\t\t\tvar target: Transform2D = rig._world[layer]\n\t\t\tt = Transform2D(-PI*0.5,Vector2(target.x.length()/bone.x.length(),float(rig.controls[link].length)/length),0,Vector2.ZERO)\n\t\t\"eyeL\",\"eyeR\",\"lidL\",\"lidR\":\n\t\t\tvar left := role.ends_with(\"L\")\n\t\t\tvar lid := role.begins_with(\"lid\")\n\t\t\tvar open := float(v[5])\n\t\t\tvisible = (open < 0.16) == lid\n\t\t\tvar x: float = -7.0+float(v[6]) if left else 76.0+0.84*v[6]\n\t\t\tvar y := (21.0 if left else 17.0)+(0.0 if lid else 3.0-3.0*open)\n\t\t\tt = Transform2D(0.0,Vector2(1.06 if left else -0.87,1.0 if lid else open),0,Vector2(x,y))\n\t\t\"smile\":\n\t\t\tvisible = v[7]>0.15\n\t\t\tt = Transform2D(deg_to_rad(-5.0),Vector2(36,45))*Transform2D(0.0,Vector2(1.0,v[7]),0,Vector2(0,2))\n\t\t\"blushL\",\"blushR\":\n\t\t\tvar left := role==\"blushL\"\n\t\t\tvar p := Vector2(-31,47) if left else Vector2(91,39)\n\t\t\tt = Transform2D(deg_to_rad(-8.0),Vector2.ONE*(1.0 if left else 0.74),0,p+Vector2(v[6]*0.35,0))\n\t\t\"ribbonL\":\n\t\t\tt = Transform2D(deg_to_rad(v[5]),Vector2(-2,1))\n\t\t\"ribbonR\":\n\t\t\tt = Transform2D(deg_to_rad(v[5]*0.7+8.0),Vector2(-5,1))\n\tpoly.visible = visible\n\tif visible and (not _initialized or not t.is_equal_approx(_previous)):\n\t\tpoly.polygon = (bind*t)*source\n\t\t_previous = t\n\t\t_initialized = true\n\nfunc _settings(rig) -> Dictionary:\n\tvar cfg: Dictionary = rig._clip.cloth.get(layer,{})\n\tif not rig.use_velocity or not cfg.get(\"enabled\",false):\n\t\treturn cfg\n\t# При разгоне край фартука не должен перескакивать между двумя позами.\n\tvar slow: bool = rig.speed<90.0\n\tvar a: Dictionary = rig.clips.get(\"idle\" if slow else \"walk\",rig._clip).cloth.get(layer,cfg)\n\tvar b: Dictionary = rig.clips.get(\"walk\" if slow else \"run\",rig._clip).cloth.get(layer,cfg)\n\tif not a.enabled or not b.enabled or a.edge!=b.edge:\n\t\treturn cfg\n\tvar t := smoothstep(0.0,90.0,rig.speed) if slow else smoothstep(265.0,760.0,rig.speed)\n\tvar result := cfg.duplicate()\n\tfor key in [\"inertia\",\"delay\",\"wave\"]:\n\t\tresult[key] = lerpf(a[key],b[key],t)\n\treturn result\n\nfunc _mesh(rig, v: Array) -> void:\n\tvar part: Dictionary = rig.controls[layer]\n\tvar anchor := Vector2(part.pivot[0],part.pivot[1])\n\tvar cfg := _settings(rig)\n\tvar fabric: bool = cfg.get(\"enabled\",false) and rig.cloth_strength>0.0\n\tvar space := bind\n\tif part.get(\"skin\",false):\n\t\tspace = Transform2D(0,-rig.origin)*rig._world[layer]\n\tif not fabric and part.pins.is_empty() and _initialized and space.is_equal_approx(_previous):\n\t\treturn\n\tvar moved := PackedVector2Array()\n\tmoved.resize(source.size())\n\t_rows.clear()\n\tvar phase := 0.0\n\tif fabric:\n\t\tvar cycle: float = rig._cloth_cycle if rig.use_velocity else rig._frame/float(rig._clip.frames)\n\t\tphase = TAU*float(cfg.cycles)*cycle\n\tfor i in source.size():\n\t\tvar uv := source[i]\n\t\tvar p := uv if part.pins.is_empty() else _warp(uv,part,v)\n\t\tif fabric:\n\t\t\tp += _cloth(uv,part,cfg,anchor,rig,phase)*rig.cloth_strength\n\t\tmoved[i] = space*(p-anchor)\n\tpoly.polygon = moved\n\t_previous = space\n\t_initialized = not fabric\n\nstatic func _warp(uv: Vector2, part: Dictionary, v: Array) -> Vector2:\n\tvar total := 0.0\n\tvar drag := Vector2.ZERO\n\tvar center := Vector2.ZERO\n\tvar dot := 0.0\n\tvar cross := 0.0\n\tfor i in part.pins.size():\n\t\tvar pin: Dictionary = part.pins[i]\n\t\tvar a := Vector2(pin.x,pin.y)-uv\n\t\tvar b := Vector2(v[5+2*i],v[6+2*i])\n\t\tif a.length_squared()<1e-9:\n\t\t\treturn uv+b\n\t\tvar w := 1.0/a.length_squared()\n\t\ttotal += w\n\t\tdrag += b*w\n\t\tif part.rigid:\n\t\t\tcenter += a*w\n\t\t\tdot += w*a.dot(a+b)\n\t\t\tcross += w*a.cross(b)\n\tif part.rigid and total>0.0 and part.pins.size()>1:\n\t\tdot -= center.dot(center+drag)/total\n\t\tcross -= center.cross(drag)/total\n\t\tif Vector2(dot,cross).length()>1e-9:\n\t\t\tdrag += center-center.rotated(atan2(cross,dot))\n\tvar influence := float(part.falloff)*maxf(part.width,part.height)\n\treturn uv+drag/(total+1.0/(influence*influence))\n\nfunc _cloth(uv: Vector2, part: Dictionary, cfg: Dictionary, anchor: Vector2, rig, phase: float) -> Vector2:\n\tvar side: bool = cfg.edge in [\"left\",\"right\"]\n\tvar flip := -1.0 if cfg.edge in [\"right\",\"bottom\"] else 1.0\n\tvar span := float(part.height if side else part.width)\n\tvar size := float(part.width if side else part.height)\n\tvar along := (uv.x if side else uv.y)/size\n\tvar across := (uv.y if side else uv.x)/span\n\tvar depth := clampf(((along if flip>0 else 1.0-along)*6.0-1.0)/5.0,0,1)\n\tif depth <= 0.0:\n\t\treturn Vector2.ZERO\n\tvar weight := pow(depth,1.4)\n\tfor pin in part.pins:\n\t\tif pin.get(\"fixed\",false):\n\t\t\tweight *= smoothstep(0.0,minf(size,span)*0.22,uv.distance_to(Vector2(pin.x,pin.y)))\n\tvar p := uv-anchor\n\tif not _rows.has(depth):\n\t\tvar delay := float(cfg.delay)*0.001*(0.32+0.68*depth)\n\t\tvar now: Transform2D = rig._world[layer]\n\t\tvar inv := now.affine_inverse()\n\t\t_rows[depth]=[inv*rig.earlier(layer,delay),inv*rig.earlier(layer,delay*1.85)]\n\tvar row: Array = _rows[depth]\n\tvar delta: Vector2 = ((row[0]*p)*1.18-(row[1]*p)*0.18-p)*float(cfg.inertia)*0.01\n\tvar drag := 0.27*size*tanh((delta.y if side else delta.x)/(0.27*size))\n\tvar lift := 0.14*size*tanh(flip*(delta.x if side else delta.y)/(0.36*size))\n\tvar flutter := float(cfg.wave)*0.00165*minf(size,span*1.35)\n\tvar angle := phase+PI*(across*1.84-depth*0.72)\n\tvar curl := sin(angle)+0.22*sin(2.0*angle-0.6)\n\tvar sway := 0.76*sin(phase-depth*1.7)+0.34*sin(angle-0.8)\n\tvar dx := weight*(drag-lift*(across-0.5)*1.25+flutter*sway)\n\tvar dy := weight*flip*(lift+flutter*0.61*curl-0.45*dx*dx/size)\n\treturn Vector2(dy,dx) if side else Vector2(dx,dy)\n","spool/SpoolGoal.gd":"extends Marker2D\n## Снимите флажок, чтобы положение задавалось анимацией. Координаты локальны для Character.\n@export var use_own_position := false\n## При нуле локальные углы костей задаются вручную, при единице работает IK.\n@export_range(0.0,1.0,0.01) var influence := 1.0\n@export_enum(\"Влево:-1\",\"Вправо:1\") var bend := 1\n@export var allow_stretch := false\n"}
  const clips=ids.map(id=>pr.clips.find(c=>c.id===id))
  if(!clips.length||clips.some(c=>!c))throw Error('Выберите анимацию для экспорта.')
  if(!pr.layers.some(drawable)&&!pr.bones.length)throw Error('Добавьте рисунок или кость.')
  const files=blender?[]:Object.entries(examples),art=new Map(),plan=[]
  const rest=solveTransforms(pr,baseClip,0,plan)
  const initial=pr.bones.some(b=>b.smart)?solveTransforms(pr,{...baseClip},0):rest
  const [ox,oy]=rest.root?.layer.base||[pr.width/2,pr.height]
  const origin=atRest(ox,oy),world=id=>rest[id]?.world||origin
  const projectPose=id=>relativePose(origin,world(id))
  const q=v=>JSON.stringify(v,(k,x)=>typeof x==='string'?x.replace(/[\u0000-\u001f]/g,' '):x)
  const num=x=>Math.round(x*1e7)/1e7
  const vec=(x,y)=>'Vector2('+num(x)+', '+num(y)+')'
  const packed=a=>'PackedVector2Array('+a.flat().map(num).join(', ')+')'
  const tr=v=>{
    const c=num(Math.cos(v[2]*rad)*v[3]),s=num(Math.sin(v[2]*rad)*v[3])
    return 'Transform2D('+[c,s,-s,c,num(v[0]),num(v[1])].join(', ')+')'
  }
  const node=(name,type,parent)=>'[node name='+q(name)+' type="'+type+'"'+(parent?' parent='+q(parent):'')+']'
  const rs=['[ext_resource type="Script" path="SpoolRig.gd" id="script"]',
    '[ext_resource type="Script" path="SpoolGoal.gd" id="goal"]']
  const tree=[],layers=[],clock=[],shapes=[]
  const data=Object.fromEntries(controls(pr).map(l=>{
    const {id,name,kind,parent,base,hidden,length,limits,ik,width,height,pivot,pins,falloff,rigid}=l
    return [id,{name,kind,parent,base,folder:folderOf(pr,l),length,limits,ik,hidden,width,height,pivot,pins,falloff,rigid,skin:l.skin?true:undefined}]
  }))
  const boneData=nativeBones(pr)
  const parent=l=>limbSpec[l.id]?.[2]??l.parent
  const paths={}
  const angles={root:[144,-90],head:[76,-90],body:[55,-90],face:[32,40],skirt:[53,90],bow:[48,170],antenna:[59,-103],duster:[155,-90]}
  function branch(id) {
    for(const l of boneData.filter(b=>parent(b)===id)){
      const path=id?paths[id]+'/':''
      paths[l.id]=path+l.id
      const t=tr(relativePose(world(id),world(l.id))),[len,ang]=angles[l.id]||[l.length||28,0]
      tree.push(node(l.id,'Bone2D',id?'Skeleton2D/'+paths[id]:'Skeleton2D'),'transform = '+t,'rest = '+t,
        'auto_calculate_length_and_angle = false','length = '+num(len),'bone_angle = '+ang,
        'metadata/spool_name = '+q(l.name),'metadata/spool_id = '+q(l.id),'')
      branch(l.id)
    }
  }
  branch(null)
  if(Object.keys(paths).length!==boneData.length)throw Error('Проверьте иерархию костей.')
  tree.push(node('Targets','Node2D','.'),'')
  for(const b of pr.bones.filter(b=>b.ik)){
    const id=b.ik.target,n=rest[id]
    tree.push(node(id,'Marker2D','Targets'),'position = '+vec(n.goal[0]-ox,n.goal[1]-oy),
      'script = ExtResource("goal")','influence = '+b.ik.weight,'bend = '+b.ik.bend,
      'allow_stretch = '+b.ik.stretch,'metadata/spool_id = '+q(id),'')
  }
  async function texture(id,l,draw) {
    if(art.has(id))return art.get(id)
    const image=l.kind==='image',grid=image||l.id==='skirt'
    const w=grid?l.width:512,h=grid?l.height:512
    const density=scale*(image?1:2)
    const W=Math.max(1,Math.round(w*density)),H=Math.max(1,Math.round(h*density))
    if(W*H>24500000||W>8192||H>8192)throw Error('Слишком крупная текстура для рига. Уменьшите разрешение.')
    const sx=W/w,sy=H/h,cv=surface(W,H),c=cv.getContext('2d',{willReadFrequently:!grid})
    const pivot=grid?l.pivot:[w/2,h/2]
    c.scale(sx,sy)
    if(image)c.drawImage(bitmaps.get(l.src).img,0,0)
    else {c.translate(...pivot);Ink.begin(c);draw()}
    let x=0,y=0,r=W,b=H,out=cv
    if(!grid){
      x=W;y=H;r=0;b=0
      const pixels=c.getImageData(0,0,W,H).data
      for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(pixels[4*(i+j*W)+3]){
        x=Math.min(i,x);y=Math.min(j,y);r=Math.max(r,i+1);b=Math.max(b,j+1)
      }
      x=Math.max(x-2,0);y=Math.max(y-2,0);r=Math.min(W,r+2);b=Math.min(H,b+2)
      if(x>=r||y>=b)throw Error('Не удалось отрисовать деталь '+id)
      out=surface(r-x,b-y)
      out.getContext('2d').drawImage(cv,-x,-y)
    }
    const name=(blender?'Blender':'spool')+'/art/'+id+'.png',key='t'+art.size
    files.push([name,await png(out)])
    rs.push('[ext_resource type="Texture2D" path='+q(name.slice(6))+' id="'+key+'"]')
    const info={key,id,sx,sy,w:r-x,h:b-y,x:x/sx-pivot[0],y:y/sy-pivot[1]}
    art.set(id,info)
    cv.width=out.width=1
    return info
  }
  function mesh(l,path,name,t,bone,offset=atRest(),role=''){
    const grid=canMesh(l)&&(l.skin||l.pins.length||clips.some(c=>c.cloth?.[l.id]?.enabled))
    let vertices,uv,polygons=[],weights=[],base,faces,matrix
    if(grid){
      const m=meshAt(rest[l.id]),idx=new Map(m.vertices.map((v,i)=>[v,i]))
      faces=m.triangles.map(tri=>tri.map(v=>idx.get(v)))
      if(!blender)polygons=faces.map(tri=>'PackedInt32Array('+tri.join(', ')+')')
      vertices=m.vertices.map(p=>[p.x-l.pivot[0],p.y-l.pivot[1]])
      base=m.vertices.map(p=>[p.u,p.t])
      uv=base.map(([u,v])=>[u*t.sx,v*t.sy])
      if(l.skin){
        matrix=base.map(([u,v])=>weightsAt(l.skin,u,v))
        if(!blender)for(const id of l.skin.bones)weights.push(q(paths[id]),'PackedFloat32Array('+matrix.map(row=>num(row[id]||0)).join(', ')+')')
      }
    }else{
      uv=[[0,0],[t.w,0],[t.w,t.h],[0,t.h]]
      vertices=uv.map(([x,y])=>[x/t.sx+t.x,y/t.sy+t.y])
    }
    if(!blender&&!weights.length)weights.push(q(paths[bone]),'PackedFloat32Array('+vertices.map(()=>1).join(', ')+')')
    const bind=projectPose(bone),shape=vertices.map(([x,y])=>{
      if(role==='eyeL')x*=1.06
      if(role==='eyeR')x*=-.87
      if(role==='legLink'||role==='armLink')y*=rest[bone].layer.length/(role==='legLink'?56:43)
      return point(bind,...point(offset,x,y))
    })
    if(blender){
      parts.push({id:l.id,name,bone,image:t.id,role,verts:shape,uv:uv.map(([x,y])=>[x/t.w,1-y/t.h]),faces,matrix,
        source:role?vertices:undefined,grid:!!base,bind})
      return
    }
    const up='../'.repeat(path.split('/').length+1)
    shapes.push(node(name,'Polygon2D',path),'texture = ExtResource("'+t.key+'")',
      'skeleton = NodePath("'+up+'Skeleton2D")','polygon = '+packed(shape),'uv = '+packed(uv),
      'bones = ['+weights.join(', ')+']')
    if(polygons.length)shapes.push('polygons = ['+polygons.join(', ')+']')
    if(role==='armLink'||role==='legLink')shapes.push('metadata/spool_link = '+q(bone),'metadata/spool_length = '+(role==='armLink'?43:56))
    if(role||grid){
      shapes.push('metadata/spool_role = '+q(role||'mesh'),'metadata/spool_bind = '+tr(bind),
        'metadata/spool_source = '+packed(base||vertices))
      if(role.startsWith('lid')||role==='smile')shapes.push('visible = false')
    }
    shapes.push('')
  }
  const visParent=l=>l.id==='face'?'head':l.folder||null
  let count=0
  const imageIDs=new Map()
  async function emit(id,path){
    for(const l of pr.layers.filter(l=>l.id!=='root'&&visParent(l)===id)){
      const p=path+'/'+l.id
      layers.push(node(l.id,'Node2D',path),'metadata/spool_id = '+q(l.id),'metadata/spool_name = '+q(l.name))
      if(l.hidden)layers.push('visible = false')
      if(drawable(l)&&initial[l.id].inactive)layers.push('modulate = Color(1, 1, 1, 0)')
      layers.push('')
      if(drawable(l)){
        await step(count++)
        const part=async(name,key,draw,bone=l.id,offset=atRest(),role='')=>mesh(l,p,name,await texture(key,l,draw),bone,offset,role)
        const far=l.id.endsWith('R')
        if(limbSpec[l.id]){
          const [,a,b]=limbSpec[l.id],arm=l.id.startsWith('hand')
          for(const [id,top] of [[a,true],[b,false]]){
            const method=arm?top?'armTop':'armBase':top?'legTop':'legBase'
            await part(top?'Upper':'Lower',id,()=>Ink[method](far),id,atRest(0,0,-90),arm?'armLink':'legLink')
          }
          if(!l.mountOnly)await part('Tip',l.id,()=>arm?Ink.glove(far):Ink.boot(far))
        }else if(l.id==='face'){
          for(const key of ['L','R']){
            const left=key==='L'
            await part('Eye'+key,'eye',()=>Ink.eye(0,0,1,1,0),l.id,atRest(left?-7:76,left?21:17),'eye'+key)
            await part('Lid'+key,'lid',()=>Ink.eye(0,0,1,0,0),l.id,atRest(),'lid'+key)
          }
          await part('Mouth','mouth',Ink.mouth,l.id,atRest(36,45,-5))
          await part('Smile','smile',Ink.smile,l.id,atRest(),'smile')
          for(const key of ['L','R'])await part('Blush'+key,'blush',Ink.blush,l.id,key==='L'?atRest(-31,47,-8):atRest(91,39,-8,.74),'blush'+key)
        }else if(l.id==='bow'){
          await part('RibbonL','ribbonL',Ink.ribbonL,l.id,atRest(-2,1),'ribbonL')
          await part('RibbonR','ribbonR',Ink.ribbonR,l.id,atRest(-5,1,8),'ribbonR')
          await part('Knot','knot',Ink.knot)
        }else if(l.kind==='image'){
          if(!imageIDs.has(l.src))imageIDs.set(l.src,'image_'+imageIDs.size)
          await part('Art',imageIDs.get(l.src))
        }else if(!l.mountOnly)await part('Art',l.id,()=>Ink[l.id](l.base))
        layers.push(...shapes.splice(0))
      }
      await emit(l.id,p)
    }
  }
  await emit(null,'Layers')
  if(blender) {
    const bones=boneData.map(l=>{
      const [length,axis]=angles[l.id]||[l.length||28,0]
      return {id:l.id,parent:parent(l),bind:projectPose(l.id),axis,length}
    })
    const data={format:'spool.blender.1',name:pr.name,size:[pr.width,pr.height],origin:[ox,oy],bones,parts}
    return blenderFiles(pr,clips,data,files,step,count)
  }
  const labels={},motion={},library=[]
  for(const [i,c] of clips.entries()){
    const key=c.id==='RESET'?'_RESET':c.id,anim='Motion_'+i,d=c.frames/c.fps
    labels[key]=c.name
    motion[key]={frames:c.frames,fps:c.fps,tracks:c.tracks,blinks:c.blinks||[],cloth:c.cloth||{}}
    library.push('&'+q(key)+': SubResource("'+anim+'")')
    clock.push('[sub_resource type="Animation" id="'+anim+'"]','resource_name = '+q(key),'length = '+d,'loop_mode = 1','step = '+1/c.fps,
      'tracks/0/type = "value"','tracks/0/path = NodePath(".:phase")','tracks/0/interp = 1','tracks/0/loop_wrap = false',
      'tracks/0/keys = { "times": PackedFloat32Array(0, '+d+'), "transitions": PackedFloat32Array(1, 1), "update": 0, "values": [0.0, 1.0] }','')
  }
  const scene=['[gd_scene load_steps='+(rs.length+clips.length+2)+' format=3]','',...rs,'',...clock,
    '[sub_resource type="AnimationLibrary" id="Library"]','_data = {'+library.join(', ')+'}','','[node name="Character" type="Node2D"]','script = ExtResource("script")',
    'metadata/spool_name = '+q(pr.name),'metadata/spool_size = '+vec(pr.width,pr.height),'metadata/spool_origin = '+vec(ox,oy),
    'metadata/spool_smart = '+q(pr.bones.some(b=>b.smart)?smartRules(pr):[]),
    'metadata/spool_clips = '+q(labels),'metadata/spool_motion = '+q(motion),'metadata/spool_controls = '+q(data),'metadata/spool_plan = '+q(plan),'',
    node('Skeleton2D','Skeleton2D','.'),'',...tree,node('Layers','Node2D','.'),'',...layers,
    node('AnimationPlayer','AnimationPlayer','.'),'libraries = {&"": SubResource("Library")}',
    'autoplay = &'+q(labels.idle?'idle':Object.keys(labels)[0]),''].join('\n')
  files.push(['spool/Character.tscn',scene])
  return files
}

// Координаты сеток в исходной позе скелета, до модификатора Armature.
async function blenderFiles(pr,clips,data,files,step,start) {
  const importer="\"\"\"Spool to Blender 5. Run in the Text Editor or with\nblender -b --factory-startup --python-exit-code 1 -P import_spool.py -- new.blend\n\"\"\"\nimport bpy\nimport json\nimport math\nimport re\nimport sys\nfrom cmath import rect\nfrom functools import cache\nfrom pathlib import Path\nimport numpy as np\n\nUNIT = 0.1\nRAD = math.pi / 180\n# Blender может округлять значение драйвера 0.0001 до нуля.\nMIN_FIX_SCALE = 0.0002\nHERE = Path(__file__).resolve().parent\nif not (HERE / 'rig.json').is_file() and getattr(bpy.context.space_data, 'text', None):\n    HERE = Path(bpy.path.abspath(bpy.context.space_data.text.filepath)).resolve().parent\nOUT = None\nif bpy.app.background and '--' in sys.argv:\n    args = sys.argv[sys.argv.index('--') + 1:]\n    if len(args) != 1 or not args[0].lower().endswith('.blend'):\n        raise ValueError('Expected one new .blend path after --')\n    OUT = Path(args[0]).resolve()\n    if OUT.exists():\n        raise FileExistsError(OUT)\nif bpy.app.version < (5, 0, 0):\n    raise RuntimeError('Open this importer with Blender 5 or newer')\nD = json.loads((HERE / 'rig.json').read_text(encoding='utf8'))\nif D.get('format') != 'spool.blender.1' or not D['clips']:\n    raise ValueError('Expected rig.json exported by Spool 5')\nlayers = D['layers']\nbones = {b['id']: b for b in D['bones']}\nrules = {r['id']: r for r in D['rules']}\nfor key in [*layers, *bones, *rules, *(m['image'] for m in D['parts'])]:\n    if not re.fullmatch('[a-zA-Z][a-zA-Z0-9_]{0,63}', key):\n        raise ValueError('Invalid rig identifier')\nfor m in D['parts']:\n    path = (HERE / 'art' / (m['image'] + '.png')).resolve()\n    if not path.is_relative_to(HERE) or not path.is_file():\n        raise ValueError('Missing local texture ' + m['image'])\n\n# В интерактивном режиме исходная сцена и её объекты сохраняются.\nif OUT and not bpy.data.filepath and '--factory-startup' in sys.argv:\n    bpy.ops.wm.read_factory_settings(use_empty=True)\n    scene = bpy.context.scene\n    for screen in bpy.data.screens:\n        for area in screen.areas:\n            if area.type=='FILE_BROWSER' and area.spaces.active.params:\n                params = area.spaces.active.params\n                # В .blend попадает весь буфер поля, включая хвост предыдущей строки.\n                params.directory = b'/' * len(params.directory)\n                params.directory = b'//'\nelse:\n    if bpy.context.mode != 'OBJECT':\n        bpy.ops.object.mode_set(mode='OBJECT')\n    scene = bpy.data.scenes.new('Spool')\n    bpy.context.window.scene = scene\nscene.unit_settings.scale_length = 0.1\nscene.name = D['name']\nscene.render.fps = max(c['fps'] for c in D['clips'])\nscene.render.fps_base = 1\nscene.render.resolution_x, scene.render.resolution_y = D['size']\nscene.render.resolution_percentage = 100\nscene.render.film_transparent = True\nscene.render.use_stamp_filename = False\nscene.render.image_settings.file_format = 'PNG'\nscene.render.image_settings.color_mode = 'RGBA'\nscene.view_settings.view_transform = 'Standard'\nscene.render.engine = 'CYCLES'\nscene.cycles.device = 'CPU'\nscene.cycles.samples = 24\nscene.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'\nscene.cycles.filter_width = 0.7\nscene.cycles.preview_samples = 2\nscene.cycles.max_bounces = 1\nscene.cycles.transparent_max_bounces = min(1024, len(D['parts'])+4)\nscene.cycles.use_denoising = False\n\narm = bpy.data.armatures.new('Spool')\nrig = bpy.data.objects.new('Spool · ' + D['name'], arm)\nscene.collection.objects.link(rig)\nrig.show_in_front = True\narm.display_type = 'OCTAHEDRAL'\narm.show_names = bool(rules)\nrig.select_set(True)\nbpy.context.view_layer.objects.active = rig\ncollections = {k:arm.collections.new(k) for k in ('Control','Rig','Details','Corrections','IK')}\ncollections['Corrections'].is_visible = False\ncollections['Details'].is_visible = False\ncollections['IK'].is_visible = False\ncollections['Rig'].is_visible = not rules\norigin = [0,0,0,1,1]\nsamples = [f for c in D['clips'] for f in c['frames']]\ncurves = {}\nactions = {}\nprop_paths = {}\nweights = {}\npose_values = {}\ntheta = {}\nangle_paths = {}\nterms = {}\n\ndef xyz(x,y):\n    return x*UNIT, -y*UNIT, 0\n\ndef number(x):\n    x = float(x)\n    if not math.isfinite(x):\n        raise ValueError('Non-finite rig value')\n    return format(x, '.10g')\n\ndef driver(obj, prop, expr, inputs, index=-1):\n    curve = obj.driver_add(prop, index)\n    d = curve.driver\n    d.type = 'SCRIPTED'\n    d.use_self = False\n    for name, path in inputs.items():\n        var = d.variables.new()\n        var.name = name\n        var.type = 'SINGLE_PROP'\n        var.targets[0].id = rig\n        var.targets[0].data_path = path\n    if len(expr) > 255:\n        raise ValueError('Too many terms in driver')\n    d.expression = expr\n    return curve\n\ndef custom(owner, key, value, lo, hi, title=''):\n    owner[key] = float(value)\n    owner.id_properties_ui(key).update(min=float(lo),max=float(hi),default=float(value),description=title)\n    return ('' if owner==rig else owner.path_from_id()) + '[\"' + key + '\"]'\n\ndef channel(path, index, values, default, group):\n    arr = np.asarray(values, dtype=float)\n    if not np.isfinite(arr).all():\n        raise ValueError('Invalid animation data')\n    if np.max(abs(arr-default)) > 1e-7:\n        curves[path,index] = (arr,group)\n\ndef smart_term(target, index, key, amount):\n    if abs(amount)>1e-10:\n        terms.setdefault((target,index),[]).append((key,amount))\n\ndef weighted_driver(obj, prop, items, base=0.0, index=-1):\n    links = {}\n    expr = number(base)\n    for i,(key,amount) in enumerate(items):\n        name = 'v'+str(i)\n        links[name] = weights[key]\n        expr += '+' + name + '*' + number(amount)\n    if len(expr) > 230:\n        # Промежуточные простые выражения обходят предел в 256 символов.\n        small = []\n        for i in range(0,len(items),7):\n            part = items[i:i+7]\n            key = ('sum',len(weights))\n            name = 'sum_'+str(key[1])\n            weights[key] = custom(rig,name,0,-1e10,1e10)\n            weighted_driver(rig,'[\"'+name+'\"]',part)\n            small.append((key,1.0))\n        return weighted_driver(obj,prop,small,base,index)\n    if prop=='scale':\n        expr = 'max('+number(MIN_FIX_SCALE)+','+expr+')'\n    return driver(obj,prop,expr,links,index)\n\nfor id,b in bones.items():\n    t = b['bind']\n    p = bones[b['parent']]['bind'] if b['parent'] else origin\n    q = complex(t[0]-p[0],p[1]-t[1])*rect(1/p[3],p[2]*RAD)\n    b['rest'] = [q.real,-q.imag,t[2]-p[2],t[3]/p[3]]\n    b['axes'] = rect(UNIT*p[3],(b['rest'][2]+90+b['axis'])*RAD)\n    b['values'] = np.array([f['v'][id] for f in samples],float)\n\nfor src,rule in rules.items():\n    for i,p in enumerate(rule['poses']):\n        for id,row in p['changes'].items():\n            if id not in bones:\n                continue\n            b = bones[id]\n            shift = complex(row[0],-row[1])*b['axes']\n            # Перемещение целей IK уже учтено в поворотах плеча и предплечья.\n            if b['parent'] == layers[id]['parent']:\n                smart_term(id,0,(src,i),shift.real)\n                smart_term(id,1,(src,i),shift.imag)\n            smart_term(id,2,(src,i),-row[2]*RAD)\n            smart_term(id,3,(src,i),row[3]/b['rest'][3])\n\nbpy.ops.object.mode_set(mode='EDIT')\ndef edit_bone(name, at, angle, length, group, deform=True):\n    eb = arm.edit_bones.new(name)\n    eb.head = xyz(*at)\n    delta = rect(max(length,0.1),-angle*RAD)\n    eb.tail = xyz(at[0]+delta.real,at[1]-delta.imag)\n    eb.align_roll((0,0,1))\n    eb.use_deform = deform\n    collections[group].assign(eb)\n    return eb\n\nfor id,b in bones.items():\n    t = b['bind']\n    group = 'Control' if id in rules else 'Rig'\n    if id not in rules and layers[id]['kind']=='ink' and id not in ('head','root','skirt','body','handL','handR','footL','footR','duster','antenna'):\n        group = 'Details'\n    edit_bone(id,t[:2],t[2]+b['axis'],b['length']*t[3],group)\n    if any((id,i) in terms for i in range(4)):\n        edit_bone('Fix.'+id,t[:2],t[2]+b['axis'],b['length']*t[3],'Corrections',False)\nfor id,b in bones.items():\n    eb = arm.edit_bones[id]\n    fix = arm.edit_bones.get('Fix.'+id)\n    if fix:\n        eb.parent = fix\n        eb = fix\n    if b['parent']:\n        eb.parent = arm.edit_bones[b['parent']]\nfor goal in D['targets']:\n    id = goal['id']\n    b = bones[goal['lower']]\n    t = b['bind']\n    delta = rect(b['length']*t[3],-t[2]*RAD)\n    goal['at'] = (t[0]+delta.real,t[1]-delta.imag)\n    edit_bone('IK.'+id,goal['at'],-90,23,'IK',False)\nbpy.ops.object.mode_set(mode='POSE')\npose = rig.pose.bones\nfor pb in pose:\n    pb.rotation_mode = 'XYZ'\n    pb.lock_location[2] = True\n    pb.lock_rotation = (True,True,False)\n    pb.lock_scale[2] = True\n    pb.bone.color.palette = 'THEME04' if pb.name in rules else 'THEME03'\n    if pb.name in layers:\n        pb['Label'] = layers[pb.name]['name']\n\ndef control_shape(name,points,edges):\n    data = bpy.data.meshes.new(name)\n    data.from_pydata(points,edges,[])\n    return bpy.data.objects.new(name,data)\n\ndef ring(name,arm_length):\n    pts = []\n    lines = []\n    def circle(x,y,r):\n        n = len(pts)\n        for i in range(32):\n            a = i*math.tau/32\n            pts.append((x+math.cos(a)*r,y+math.sin(a)*r,0))\n            lines.append((n+i,n+(i+1)%32))\n    circle(0,0,0.55 if arm_length else 0.65)\n    if arm_length:\n        circle(0,0,.11)\n        circle(0,.8,.14)\n        pts.extend([(0,.11,0),(0,.66,0)])\n        lines.append((len(pts)-2,len(pts)-1))\n    else:\n        pts.extend([(-.82,0,0),(.82,0,0),(0,-.82,0),(0,.82,0)])\n        lines.extend([(32,33),(34,35)])\n    return control_shape(name,pts,lines)\n\ndef handle(bone,shape,color):\n    bone.custom_shape = shape\n    bone.bone.color.palette = 'CUSTOM'\n    wire = bone.bone.color.custom\n    wire.normal = color\n    wire.select = (1,.76,.38)\n    wire.active = (1,.91,.59)\n\nknob = ring('Spool.Dial',True) if rules else None\ntarget_shape = ring('Spool.Target',False) if D['targets'] else None\nfor goal in D['targets']:\n    id = goal['id']\n    pb = pose['IK.'+id]\n    handle(pb,target_shape,(1,.55,.31))\n    loc = np.array([f['goals'][id] for f in samples])-goal['at']\n    for dim,scale in enumerate([UNIT,-UNIT]):\n        channel(pb.path_from_id('location'),dim,loc[:,dim]*scale,0,pb.name)\n    # Нулевое влияние сохраняет авторский результат расчёта Spool.\n    influence = custom(pb,'IK',0,0,1,'0 · Spool FK, 1 · Blender IK')\n    lower = pose[goal['lower']]\n    ik = lower.constraints.new('IK')\n    ik.name = 'Spool · '+id\n    ik.target = rig\n    ik.subtarget = pb.name\n    ik.chain_count = 2+int(lower.parent.name.startswith('Fix.'))\n    ik.use_stretch = False\n    ik.iterations = 128\n    driver(ik,'influence','w',{'w':influence})\n    for link in [lower,pose[goal['upper']]]:\n        link.lock_ik_x = link.lock_ik_y = True\n        limits = layers[link.name].get('limits')\n        if limits:\n            base = bones[link.name]['rest'][2]\n            lo,hi = (base-limits[1])*RAD, (base-limits[0])*RAD\n            if -math.pi <= lo <= hi <= math.pi:\n                link.use_ik_limit_z = True\n                link.ik_min_z,link.ik_max_z = lo,hi\n\ndef read_solved_angle(id):\n    pair = next(t for t in D['targets'] if id in (t['upper'],t['lower']))\n    # shortcut: если поправки сами двигают цепь, оставляем входной FK-угол, чтобы избежать цикла зависимостей.\n    link = pair['lower']\n    while link:\n        if 'Fix.'+link in pose:\n            return False\n        link = bones[link]['parent']\n    return True\n\nfor id,r in rules.items():\n    pb,b = pose[id],bones[id]\n    if b['parent'] is None and not any(l['parent']==id for l in bones.values()):\n        handle(pb,knob,(.65,.83,1.0))\n    base = b['rest'][2]\n    vals = b['values'][:,2]\n    theta[id] = vals\n    name = 'Spool angle'\n    lo,hi = layers[id].get('limits',[-1e6,1e6])\n    angle_paths[id] = custom(pb,name,base,lo,hi,'Spool · угол, °')\n    rotation = pb.path_from_id('rotation_euler')+'[2]'\n    expr = 'min('+number(hi)+',max('+number(lo)+','+number(base)+'-degrees(r)))'\n    curve = driver(pb,'[\"'+name+'\"]',expr,{'r':rotation})\n    if r['ik'] and read_solved_angle(id):\n        var = curve.driver.variables[0]\n        var.type = 'TRANSFORMS'\n        target = var.targets[0]\n        target.id = rig\n        target.bone_target = id\n        target.transform_type = 'ROT_Z'\n        target.transform_space = 'LOCAL_SPACE'\n        target.rotation_mode = 'XYZ'\n    options = r['variants']\n    for i,v in enumerate(options):\n        name = 'Option '+str(i+1)\n        weights['switch',id,i] = custom(pb,name,int(i==0),0,1,v['name'])\n        tests = []\n        if i:\n            tests.append('(a>='+number(v['angle']-1e-5)+')')\n        if i+1 < len(options):\n            tests.append('(a<'+number(options[i+1]['angle']-1e-5)+')')\n        driver(pb,'[\"'+name+'\"]','*'.join(tests) or '1',{'a':angle_paths[id]})\n    stops = r['poses']\n    for i,p in enumerate(stops):\n        key = (id,i)\n        a = p['angle']\n        name = 'Pose '+str(i+1)\n        weights[key] = custom(pb,name,0,0,1,'Spool · '+str(a)+'°')\n        expr = ['1.0']\n        val = np.ones(len(samples))\n        for j in (i-1,i+1):\n            if 0<=j<len(stops):\n                x = stops[j]['angle']\n                val = np.minimum(val,(vals-x)/(a-x))\n                expr.append('(a-'+number(x)+')/'+number(a-x))\n        pose_values[key] = np.maximum(val,0)\n        eq = 'max(0.0,min('+','.join(expr)+'))' if len(expr)>1 else '1.0'\n        driver(pb,'[\"'+name+'\"]',eq,{'a':angle_paths[id]})\n\ndef correction(id,index):\n    items = terms.get((id,index),[])\n    if not items:\n        return 0\n    pb = pose['Fix.'+id]\n    if index==3:\n        for j in (0,1):\n            weighted_driver(pb,'scale',items,1.0,j)\n    else:\n        weighted_driver(pb,'location' if index<2 else 'rotation_euler',items,0.0,index)\n    return sum(w*pose_values[key] for key,w in items)\n\nfor id,b in bones.items():\n    pb = pose[id]\n    t,x = b['rest'],b['values']\n    shift = ((x[:,0]-t[0])-1j*(x[:,1]-t[1]))*b['axes']\n    angle = (t[2]-x[:,2])*RAD\n    if id not in rules:\n        angle = np.unwrap(angle)\n        angle -= round(angle[0]/math.tau)*math.tau\n    fix = correction(id,0)+1j*correction(id,1)\n    turn = correction(id,2)\n    scale = np.maximum(MIN_FIX_SCALE,1+correction(id,3))\n    shift = (shift-fix)*np.exp(-1j*turn)/scale\n    for i,vals in enumerate((shift.real,shift.imag)):\n        channel(pb.path_from_id('location'),i,vals,0,id)\n        channel(pb.path_from_id('scale'),i,x[:,3]/(t[3]*scale),1,id)\n    channel(pb.path_from_id('rotation_euler'),2,angle-turn,0,id)\n\ndef animated_prop(owner, key, values, base, lo, hi, group):\n    path = custom(owner,key,base,lo,hi)\n    channel(path,0,values,base,group)\n    return path\n\ndef exposed(id, key, index, base, lo, hi):\n    pb = pose[id]\n    values = bones[id]['values'][:,index].copy()\n    items = []\n    for src,rule in rules.items():\n        for i,p in enumerate(rule['poses']):\n            row = p['changes'].get(id)\n            if row and row[index]:\n                items.append(((src,i),row[index]))\n                values -= pose_values[src,i]*row[index]\n    source = animated_prop(pb,key,values,base,lo,hi,id)\n    if not items:\n        return source\n    name = key+' offset'\n    delta = custom(pb,name,0,-1e6,1e6)\n    weighted_driver(pb,'[\"'+name+'\"]',items)\n    name = key+' result'\n    path = custom(pb,name,base,lo,hi)\n    driver(pb,'[\"'+name+'\"]','min('+number(hi)+',max('+number(lo)+',x+d))',{'x':source,'d':delta})\n    return path\n\nif 'face' in bones:\n    eyes = exposed('face','Eyes',5,1,0,1)\n    gaze = exposed('face','Gaze',6,0,-14,14)\n    smile = exposed('face','Smile',7,0,0,1)\nif 'bow' in bones:\n    ribbon = exposed('bow','Ribbon',5,0,-360,360)\n\ndef shape(obj,name,coords):\n    if not obj.data.shape_keys:\n        obj.shape_key_add(name='Basis',from_mix=False)\n    block = obj.shape_key_add(name=name,from_mix=False)\n    block.slider_min = -1\n    block.slider_max = 1\n    xyzs = np.zeros((len(coords),3),np.float32)\n    xyzs[:,0] = coords[:,0]*UNIT\n    xyzs[:,1] = -coords[:,1]*UNIT\n    block.data.foreach_set('co',xyzs.ravel())\n    return block\n\ndef shape_control(obj,name,verts,expr,inputs):\n    driver(shape(obj,name,verts),'value',expr,inputs)\n\ndef mesh_keys(obj,part,verts):\n    id = part['id']\n    seq = np.array([f['geometry'][id] for f in samples],float)-verts\n    for m in part['morphs']:\n        key = (m['id'],m['index'])\n        points = np.array(m['points'])\n        shape_control(obj,'Pose '+key[0]+' '+str(key[1]+1),points,'w',{'w':weights[key]})\n        seq -= pose_values[key][:,None,None]*(points-verts)\n    # Базис движений ткани общий для всех клипов. Погрешность контролируем в пикселях.\n    data = seq.reshape(len(samples),-1)\n    if np.max(np.abs(data))<0.001:\n        return\n    u,s,v = np.linalg.svd(data,full_matrices=False)\n    for i,value in enumerate(s):\n        if value<0.001:\n            break\n        coeff = u[:,i]*value\n        factor = np.abs(coeff).max()\n        key = 'Warp '+str(i+1)\n        owner = pose.get(id,rig)\n        path = animated_prop(owner,key if owner!=rig else id+' '+key,coeff/factor,0,-1,1,id)\n        delta = (v[i]*factor).reshape(verts.shape)\n        shape_control(obj,key,verts+delta,'w',{'w':path})\n        data -= coeff[:,None]*v[i]\n        if np.max(np.abs(data))<0.003:\n            break\n\ndef local_art(part, points):\n    t = part['bind']\n    z = (points[:,0]+1j*points[:,1])*rect(t[3],t[2]*RAD)\n    return np.stack((t[0]+z.real,t[1]+z.imag),axis=-1)\n\ndef face_art(part, opened=1, look=0, mouth=1, bow=0):\n    role = part['role']\n    x,y = np.array(part['source'],float).T\n    left = role.endswith('L')\n    if role.startswith(('eye','lid')):\n        h = 1 if role.startswith('lid') else opened\n        u = x*(1.06 if left else -0.87) + (-7+look if left else 76+0.84*look)\n        v = y*h+(21 if left else 17)+3*(1-h)\n        return local_art(part,np.stack((u,v),axis=-1))\n    if role=='smile':\n        z = (x+1j*(y*mouth+2))*rect(1,-5*RAD) + 36+45j\n    elif role.startswith('blush'):\n        z = (x+1j*y)*rect(1 if left else .74,-8*RAD)+(-31+47j if left else 91+39j)+look*.35\n    else:\n        z = (x+1j*y)*rect(1,bow*RAD)+( -2+1j if left else -5+1j )\n    return local_art(part,np.stack((z.real,z.imag),axis=-1))\n\ndef detail_keys(obj,part,verts):\n    role = part['role']\n    if role.startswith(('eye','lid','blush')):\n        shape_control(obj,'Gaze',face_art(part,look=14),'g/14',{'g':gaze})\n        if role.startswith('eye'):\n            shape_control(obj,'Blink',face_art(part,opened=0),'1-o',{'o':eyes})\n    elif role=='smile':\n        shape_control(obj,'Smile',face_art(part,mouth=0),'1-s',{'s':smile})\n    elif role.startswith('ribbon'):\n        a = 'radians(r)' if role=='ribbonL' else 'radians(0.7*r+8)'\n        center = face_art(part,bow=180)\n        shape_control(obj,'Curl',center,'(1-cos('+a+'))/2',{'r':ribbon})\n        shape_control(obj,'Sway',face_art(part,bow=90)+(verts-center)/2,'sin('+a+')',{'r':ribbon})\n    elif role in ('armLink','legLink'):\n        # Толщина звена остаётся постоянной при продольном растяжении IK.\n        bone = bones[part['bone']]\n        def world_scale(id):\n            b = bones[id]\n            return b['values'][:,3]*(world_scale(b['parent']) if b['parent'] else 1)\n        width = world_scale(part['id'])/world_scale(part['bone']) - 1.0\n        gain = max(1,np.abs(width).max())\n        if np.abs(width).max()>1e-6:\n            path = animated_prop(pose[part['bone']],'Width',width/gain,0,-1,1,part['bone'])\n            x,y = np.array(part['source'],float).T\n            coords = np.stack((y*bone['length']/(43 if role=='armLink' else 56),-x*(1+gain)),axis=-1)\n            shape_control(obj,'Width',local_art(part,coords),'w',{'w':path})\n\nimages,folders = {},{}\nopacity = {}\nfor id,l in layers.items():\n    values = np.array([f['v'][id][4] for f in samples])\n    items = [((src,i),p['changes'][id][4]) for src,r in rules.items()\n             for i,p in enumerate(r['poses']) if id in p['changes'] and p['changes'][id][4]]\n    if l.get('hidden'):\n        opacity[id] = custom(rig,'Alpha '+id,0,0,1)\n    elif items or np.min(values)<1:\n        path = animated_prop(rig,'Alpha '+id,values,1,0,1,id)\n        if items:\n            delta = custom(rig,'Fade '+id,0,-1e6,1e6)\n            weighted_driver(rig,delta,items)\n            path_out = custom(rig,'Opacity '+id,1,0,1)\n            driver(rig,path_out,'min(1,max(0,a+d))',{'a':path,'d':delta})\n            path = path_out\n        opacity[id] = path\n\n@cache\ndef alpha(id,raw=False):\n    if not id:\n        return None\n    l = layers[id]\n    # Папка рисунка учитывается один раз, даже если в неё же входит родитель.\n    paths = [opacity.get(id),alpha(l['parent'],l['kind']!='bone')]\n    if not raw:\n        paths.append(alpha(l['folder']))\n    paths = [p for p in paths if p]\n    if len(paths)<2:\n        return next(iter(paths),None)\n    prop = custom(rig,('Raw ' if raw else 'Total ')+id,1,0,1)\n    args = dict(zip('abc',paths))\n    driver(rig,prop,'*'.join(args),args)\n    return prop\n\n@cache\ndef branch_mask(id):\n    masks = []\n    for src,r in rules.items():\n        if any(id in v['members'] for v in r['variants']):\n            masks.extend(('switch',src,i) for i,v in enumerate(r['variants']) if id not in v['members'])\n    if not masks:\n        return None\n    if len(masks)==1:\n        return weights[masks[0]]\n    prop = custom(rig,'Hide '+id,0,0,len(masks))\n    weighted_driver(rig,prop,[(key,1) for key in masks])\n    return prop\n\ndef switches(obj,id,role):\n    tests = []\n    links = {}\n    if isinstance(obj,bpy.types.Object) and alpha(id):\n        links['a'] = alpha(id)\n        tests.append('(a<=0)')\n    if branch_mask(id):\n        tests.append('hidden')\n        links['hidden'] = branch_mask(id)\n    if role.startswith(('eye','lid')):\n        links['o'] = eyes\n        tests.append('(o<0.16)' if role.startswith('eye') else '(o>=0.16)')\n    if role=='smile':\n        links['s'] = smile\n        tests.append('(s<=0.15)')\n    if tests:\n        expr = '('+'+'.join(tests)+')>0'\n        flags = ('hide',) if isinstance(obj,bpy.types.PoseBone) else ('hide_render','hide_viewport')\n        for key in flags:\n            driver(obj,key,expr,links)\n\nfor id in bones:\n    switches(pose[id],id,'')\nfor goal in D['targets']:\n    switches(pose['IK.'+goal['id']],goal['id'],'')\n\ndef material(part):\n    key,id = part['image'],part['id']\n    if key not in images:\n        raw = (HERE / 'art' / (key+'.png')).read_bytes()\n        img = bpy.data.images.new(key+'.png',width=1,height=1,alpha=True)\n        img.source = 'FILE'\n        img.filepath_raw = '//art/'+key+'.png'\n        img.pack(data=raw,data_len=len(raw))\n        if not img.packed_file or min(img.size)<1:\n            raise ValueError('Cannot load PNG '+key)\n        images[key] = img\n    mat = bpy.data.materials.new(id+' · '+part['name'])\n    if mat.node_tree is None:\n        mat.use_nodes = True\n    mat.surface_render_method = 'DITHERED'\n    nt = mat.node_tree\n    nt.nodes.clear()\n    def node(t,x,y):\n        n = nt.nodes.new(t)\n        n.location = (x,y)\n        return n\n    tex = node('ShaderNodeTexImage',-680,100)\n    tex.image = images[key]\n    tex.extension = 'CLIP'\n    tex.interpolation = 'Linear'\n    emit = node('ShaderNodeEmission',-200,0)\n    trans = node('ShaderNodeBsdfTransparent',-200,150)\n    mix = node('ShaderNodeMixShader',40,140)\n    output = node('ShaderNodeOutputMaterial',270,140)\n    nt.links.new(tex.outputs['Color'],emit.inputs['Color'])\n    factor = tex.outputs['Alpha']\n    if alpha(id):\n        mult = node('ShaderNodeMath',-395,-120)\n        mult.operation = 'MULTIPLY'\n        nt.links.new(factor,mult.inputs[0])\n        driver(mult.inputs[1],'default_value','a',{'a':alpha(id)})\n        factor = mult.outputs[0]\n    nt.links.new(factor,mix.inputs[0])\n    nt.links.new(trans.outputs[0],mix.inputs[1])\n    nt.links.new(emit.outputs[0],mix.inputs[2])\n    nt.links.new(mix.outputs[0],output.inputs['Surface'])\n    nt.nodes.active = tex\n    return mat\n\ndef folder(id):\n    if id not in folders:\n        item = layers[id] if id else {}\n        parent = folder(item.get('folder')) if id else scene.collection\n        coll = bpy.data.collections.new(item.get('name','Artwork'))\n        parent.children.link(coll)\n        folders[id] = coll\n    return folders[id]\n\nbpy.ops.object.mode_set(mode='OBJECT')\nfor index,m in enumerate(D['parts']):\n    id,role = m['id'],m['role']\n    name = id+'.'+m['name']\n    verts = face_art(m) if role.startswith(('eye','lid','smile','blush','ribbon')) else np.array(m['verts'],float)\n    mesh = bpy.data.meshes.new(name)\n    faces = m.get('faces',[[0,1,2,3]])\n    mesh.from_pydata([xyz(*v) for v in verts],[],[f[::-1] for f in faces])\n    mesh.update()\n    uv = mesh.uv_layers.new(name='UVMap')\n    for loop in mesh.loops:\n        uv.data[loop.index].uv = m['uv'][loop.vertex_index]\n    obj = bpy.data.objects.new(name,mesh)\n    folder(layers[id].get('folder')).objects.link(obj)\n    obj['Spool ID'] = id\n    obj.parent = rig\n    obj.location.z = (index+1)*0.001\n    obj.hide_select = True\n    mesh.materials.append(material(m))\n    if 'matrix' in m:\n        groups = {}\n        for i,row in enumerate(m['matrix']):\n            for key,value in row.items():\n                if key not in groups:\n                    groups[key] = obj.vertex_groups.new(name=key)\n                groups[key].add([i],float(value),'REPLACE')\n    else:\n        obj.vertex_groups.new(name=m['bone']).add(list(range(len(verts))),1,'REPLACE')\n    mod = obj.modifiers.new('Spool','ARMATURE')\n    mod.object = rig\n    mod.use_bone_envelopes = False\n    if m['grid']:\n        mesh_keys(obj,m,verts)\n    elif role:\n        detail_keys(obj,m,verts)\n    switches(obj,id,role)\n\ndef key_points(values,hold):\n    # Повтор первой позы задаёт шов. Статичные каналы получают один ключ на клип.\n    if np.ptp(values) < 1e-7:\n        return [(0,values[0],False)]\n    pts = []\n    for i,value in enumerate(values):\n        if (i>0 and i+1<len(values) and hold[i-1]==hold[i] and\n                abs(2*value-values[i-1]-values[i+1])<1e-7):\n            continue\n        pts.append((i,value,hold[i]))\n    pts.append((len(values),values[0],False))\n    return pts\n\nstart = 0\nfor clip in D['clips']:\n    n = len(clip['frames'])\n    step = scene.render.fps/clip['fps']\n    action = bpy.data.actions.new(clip['id'])\n    action.use_fake_user = True\n    action['Spool clip'] = clip['id']\n    action['Spool name'] = clip['name']\n    action['Frames'] = n\n    action['FPS'] = clip['fps']\n    action.use_frame_range = True\n    action.frame_start = 1\n    action.frame_end = max(1,round(n*step))\n    slot = action.slots.new('OBJECT',rig.name)\n    strip = action.layers.new('Spool').strips.new(type='KEYFRAME')\n    bag = strip.channelbag(slot,ensure=True)\n    holds = {}\n    for id,keys in clip['holds'].items():\n        state = keys[-1][1]\n        hits = dict(keys)\n        row = []\n        for f in range(n):\n            state = hits.get(f,state)\n            row.append(state)\n        holds[id] = row\n    straight = [False]*n\n    for (path,index),(array,group) in curves.items():\n        fc = bag.fcurves.new(path,index=index,group_name=group)\n        use_hold = group in rules or group in holds and layers[group]['kind']!='bone'\n        points = key_points(array[start:start+n],holds.get(group,straight) if use_hold else straight)\n        fc.keyframe_points.add(len(points))\n        for p,(frame,value,constant) in zip(fc.keyframe_points,points):\n            p.co = (1+frame*step,value)\n            p.interpolation = 'CONSTANT' if constant else 'LINEAR'\n        fc.update()\n        if len(points)>1:\n            fc.modifiers.new('CYCLES')\n    actions[clip['id']] = (action,slot)\n    start += n\n\nchosen = 'turn' if 'turn' in actions else next(iter(actions))\nactive,slot = actions[chosen]\nanim = rig.animation_data_create()\nanim.action = active\nanim.action_slot = slot\nscene.frame_start = 1\nscene.frame_end = max(1,round(active.frame_end))\nscene.frame_set(min(49,scene.frame_end) if chosen=='turn' else 1)\ncamera = bpy.data.cameras.new('Spool')\ncam = bpy.data.objects.new('Camera · Spool',camera)\nscene.collection.objects.link(cam)\ncamera.type = 'ORTHO'\nw,h = D['size']\ncamera.ortho_scale = max(w,h)*UNIT\nox,oy = D['origin']\ncam.location = ((w/2-ox)*UNIT,(oy-h/2)*UNIT,12)\nscene.camera = cam\nrig['Spool version'] = 5\nrig['Clips'] = ', '.join(actions)\nbpy.context.view_layer.update()\nbpy.ops.object.mode_set(mode='POSE')\nfor pb in pose:\n    pb.select = False\narm.bones.active = arm.bones.get(next(iter(rules),next(iter(bones))))\nif arm.bones.active:\n    pose[arm.bones.active.name].select = True\nfor area in bpy.context.screen.areas:\n    if area.type=='VIEW_3D':\n        space = area.spaces.active\n        space.region_3d.view_perspective = 'CAMERA'\n        space.region_3d.view_camera_zoom = 26\n        space.shading.type = 'SOLID'\n        space.shading.light = 'FLAT'\n        space.shading.color_type = 'TEXTURE'\n        space.shading.show_specular_highlight = False\n        space.shading.show_object_outline = False\n        space.overlay.show_floor = False\n        space.overlay.show_axis_x = space.overlay.show_axis_y = False\n        space.overlay.show_cursor = False\n        space.overlay.show_relationship_lines = False\n        space.overlay.show_overlays = bool(rules)\n    if area.type=='DOPESHEET_EDITOR' and area.ui_type=='TIMELINE':\n        area.ui_type = 'DOPESHEET'\n        area.spaces.active.mode = 'ACTION'\n        area.spaces.active.dopesheet.show_only_selected = False\nprint('Spool:',len(bones),'bones,',len(images),'packed textures,',len(curves),'channels,',list(actions))\nif OUT:\n    if OUT.exists():\n        raise FileExistsError(OUT)\n    bpy.ops.wm.save_as_mainfile(filepath=str(OUT),compress=True,check_existing=False)\n"
  const {parts,bones,origin}=data
  const grids=parts.filter(p=>p.grid)
  const tally=clips.reduce((sum,c)=>sum+c.frames,0)
  const points=grids.reduce((sum,p)=>sum+p.verts.length,0)
  assertFile(tally*(bones.length*3+points)<=5000000,'Очень большой объём ключей сетки для Blender. Выберите меньше клипов или уменьшите плотность сетки.')
  data.rules=smartRules(pr)
  data.targets=pr.bones.filter(b=>b.ik).map(b=>({id:b.ik.target,lower:b.id,upper:b.parent}))
  data.layers=Object.fromEntries(controls(pr).map(l=>[l.id,{name:l.name,kind:l.kind,parent:l.parent,folder:folderOf(pr,l),hidden:l.hidden,limits:l.limits,ik:l.ik}]))
  data.clips=[]
  const anchor=atRest(...origin)
  function gridVerts(n,bind,v=n.v,deform=n.deform){
    const l=n.layer,[px,py]=l.pivot
    return meshAt({...n,mesh:null,skin:null,v,deform}).vertices.map(p=>point(bind,p.x-px,p.y-py))
  }
  for(const mesh of grids){
    const l=byID(pr,mesh.id)
    mesh.morphs=[]
    for(const rule of data.rules)for(const [i,p] of rule.poses.entries()){
      const d=p.changes[l.id]
      if(!d?.slice(5).some(Boolean))continue
      const points=gridVerts({layer:l},mesh.bind,l.base.map((a,j)=>a+d[j]))
      mesh.morphs.push({id:rule.id,index:i,points})
    }
  }
  let done=0
  for(const c of clips){
    const frames=[]
    for(let f=0;f<c.frames;f++){
      if(f%3===0)await step(start+done)
      done++
      const ns=poseAt(pr,c,f),v={},geometry={}
      // Скрытые варианты тоже получают ключи, чтобы можно было переключить их уже в Blender.
      for(const {id,parent} of bones){
        const n=ns[id],local=relativePose(ns[parent]?.world||anchor,n.world)
        if(id==='face'||id==='bow')local.push(...visibleValues(n).slice(5))
        v[id]=local
      }
      for(const [id,n] of Object.entries(ns)){
        v[id]??=atRest()
        v[id][4]=authored(n)[4]
      }
      for(const m of grids){
        const n=ns[m.id],bind=n.layer.skin?relativePose(anchor,n.world):m.bind
        geometry[m.id]=gridVerts(n,bind)
      }
      const goals={}
      for(const {id} of data.targets)goals[id]=ns[id].goal.slice(0,2).map((x,i)=>x-origin[i])
      frames.push({v,geometry,goals})
    }
    const holds=Object.fromEntries(Object.entries(c.tracks).filter(([,ks])=>ks.some(k=>k.ease==='hold')).map(([id,ks])=>[id,ks.map(k=>[k.f,k.ease==='hold'])]))
    data.clips.push({id:c.id,name:c.name,fps:c.fps,frames,holds})
  }
  const json=JSON.stringify(data,(_,x)=>typeof x==='number'?Math.round(x*1e6)/1e6:x)
  return [...files,['Blender/rig.json',json],['Blender/import_spool.py',importer]]
}

const utf8=new TextEncoder()
const le16=n=>[n&255,(n>>>8)&255],le32=n=>[...le16(n),...le16(n>>>16)]
const crcTable=Uint32Array.from({length:256},(_,n)=>{
  for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1
  return n
})
// PNG уже сжат. Храним кадры в ZIP без второй компрессии.
async function zip(files) {
  const body=[],table=[]
  let offset=0,size=0
  for(const [name,file] of files) {
    const bytes=file instanceof Blob?new Uint8Array(await file.arrayBuffer()):utf8.encode(file)
    const key=utf8.encode(name),length=le32(bytes.length)
    let crc=-1
    for(const b of bytes)crc=crcTable[(crc^b)&255]^(crc>>>8)
    const info=[20,0,0,8,0,0,0,0,33,0,...le32(~crc),...length,...length,...le16(key.length),0,0]
    const hdr=Uint8Array.from([80,75,3,4,...info,...key])
    const row=Uint8Array.from([80,75,1,2,20,0,...info,0,0,0,0,0,0,0,0,0,0,...le32(offset),...key])
    body.push(hdr,file);table.push(row)
    offset+=hdr.length+bytes.length;size+=row.length
    if(offset>1900000000)throw Error('Архив слишком велик. Уменьшите размер кадра.')
  }
  const count=le16(table.length)
  const end=Uint8Array.from([80,75,5,6,0,0,0,0,...count,...count,...le32(size),...le32(offset),0,0])
  return new Blob([...body,...table,end],{type:'application/zip'})
}
function png(cv) {
  return new Promise((resolve,reject)=>cv.toBlob(b=>b?resolve(b):reject(Error('Холст слишком велик для PNG.')),'image/png'))
}
function filename(s) {
  return s.replace(/[^a-z0-9а-яё_\- ]/gi,'').trim().replace(/ +/g,'-').slice(0,60)||'spool'
}
function download(blob,name) {
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=url;a.download=name
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function frameCanvas(pr,clip,f,w=pr.width,h=pr.height,bg=null) {
  const cv=surface(w,h),c=cv.getContext('2d',{willReadFrequently:true})
  if(bg) {c.fillStyle=bg;c.fillRect(0,0,w,h)}
  c.scale(w/pr.width,h/pr.height)
  renderScene(c,pr,clip,f)
  return cv
}
function colorBin(r,g,b) {return (r>>3)*1024+(g>>3)*32+(b>>3)}
function gifPalette(samples) {
  const hist=new Map()
  for(const data of samples) for(let i=0;i<data.length;i+=4) {
    if(data[i+3]<128)continue
    const code=colorBin(data[i],data[i+1],data[i+2])
    let a=hist.get(code)
    if(!a){a=[0,0,0,0];hist.set(code,a)}
    a[0]+=data[i];a[1]+=data[i+1];a[2]+=data[i+2];a[3]++
  }
  const colors=Array.from(hist.values(),a=>[a[0]/a[3],a[1]/a[3],a[2]/a[3],Math.sqrt(a[3])])
  if(!colors.length)colors.push([0,0,0,1])
  function box(items) {
    let axis=0,span=-1,weight=0
    for(let i=0;i<3;i++) {
      let lo=255,hi=0
      for(const p of items){lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i]);if(i===0)weight+=p[3]}
      if(hi-lo>span){axis=i;span=hi-lo}
    }
    return {items,weight,axis,score:span*span*weight}
  }
  const groups=[box(colors)]
  while(groups.length<255) {
    groups.sort((a,b)=>b.score-a.score)
    if(!groups[0].score)break
    const {items,axis,weight}=groups.shift()
    items.sort((a,b)=>a[axis]-b[axis])
    let n=1,total=items[0][3]
    while(total<weight/2&&n<items.length-1)total+=items[n++][3]
    groups.push(box(items.slice(0,n)),box(items.slice(n)))
  }
  const rgb=new Uint8Array(768),cache=new Uint8Array(32768)
  groups.forEach(({items,weight},i)=>{
    for(let k=0;k<3;k++)rgb[(i+1)*3+k]=Math.round(items.reduce((s,c)=>s+c[k]*c[3],0)/weight)
  })
  function index(r,g,b) {
    const code=colorBin(r,g,b)
    if(cache[code])return cache[code]
    let best=Infinity,n=1
    for(let i=1;i<=groups.length;i++) {
      const ds=(rgb[i*3]-r)**2*2+(rgb[i*3+1]-g)**2*3+(rgb[i*3+2]-b)**2
      if(ds<best){best=ds;n=i}
    }
    return cache[code]=n
  }
  return {rgb,index}
}
function gifLzw(data,index) {
  const dict=new Map(),compressed=[]
  let bits=9,next=258,word=-1,buffer=0,used=0
  function emit(code) {
    buffer|=code<<used
    used+=bits
    while(used>=8){compressed.push(buffer&255);buffer>>>=8;used-=8}
  }
  emit(256)
  for(let i=0;i<data.length;i+=4) {
    const color=data[i+3]<128?0:index(data[i],data[i+1],data[i+2])
    if(word<0){word=color;continue}
    const key=word*256+color,found=dict.get(key)
    if(found!==undefined){word=found;continue}
    emit(word)
    if(next===1<<bits&&bits<12)bits++
    if(next<4096)dict.set(key,next++)
    else {emit(256);dict.clear();next=258;bits=9}
    word=color
  }
  emit(word)
  if(next===1<<bits&&bits<12)bits++
  emit(257)
  if(used)compressed.push(buffer&255)
  const blocks=new Uint8Array(compressed.length+Math.ceil(compressed.length/255)+1)
  let at=0
  for(let i=0;i<compressed.length;i+=255) {
    const chunk=compressed.slice(i,i+255)
    blocks[at++]=chunk.length;blocks.set(chunk,at);at+=chunk.length
  }
  return blocks
}
function gifWriter(w,h,fps,samples) {
  const {rgb,index}=gifPalette(samples),wh=[...le16(w),...le16(h)]
  const parts=['GIF89a',Uint8Array.from([...wh,247,0,0]),rgb,Uint8Array.of(33,255,11),'NETSCAPE2.0',Uint8Array.of(3,1,0,0,0)]
  return {
    frame(i,data) {
      const delay=Math.round(100*(i+1)/fps)-Math.round(100*i/fps)
      parts.push(Uint8Array.from([33,249,4,9,...le16(delay),0,0,44,0,0,0,0,...wh,0,8]),gifLzw(data,index))
    },
    finish(){return new Blob([...parts,Uint8Array.of(59)],{type:'image/gif'})}
  }
}
function rgba(cv){return cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data}
function atlasInfo(pr,clip,w,h,cols,gap,file) {
  const cellW=w+gap*2,cellH=h+gap*2,rows=Math.ceil(clip.frames/cols)
  const anchor=pr.layers.find(l=>l.id==='root')?.base||[pr.width/2,pr.height]
  return {
    image:file,id:clip.id,name:clip.name,layers:hierarchy(pr),order:'back-to-front',blinks:clip.blinks||[],fps:clip.fps,count:clip.frames,loop:true,columns:cols,rows,
    width:cols*cellW,height:rows*cellH,frameWidth:w,frameHeight:h,padding:gap,
    origin:{x:round(anchor[0]*w/pr.width),y:round(anchor[1]*h/pr.height)},
    frames:Array.from({length:clip.frames},(_,i)=>({index:i,x:i%cols*cellW+gap,y:Math.floor(i/cols)*cellH+gap,w,h,durationMs:round(1000/clip.fps)}))
  }
}
const isRigFormat=t=>t==='godot'||t==='blender'
const layerExport=type=>type==='layers'||isRigFormat(type)
async function renderFiles(pr,clip,options,step) {
  const {type,w,h,cols,gap,bg,frame,name}=options,files=[]
  const info=atlasInfo(pr,clip,w,h,cols,gap,name+'.png')
  if(type==='layers')return layerAtlases(pr,clip,info,step,name)
  if(type==='frame')return [[name+'_'+String(frame).padStart(3,'0')+'.png',await png(frameCanvas(pr,clip,frame,w,h,bg))]]
  if(type==='atlas'&&(info.width>16384||info.height>16384||info.width*info.height>65000000))
    throw Error('Атлас слишком большой. Уменьшите масштаб или измените число столбцов.')
  const atlas=type==='atlas'?surface(info.width,info.height):null
  let gif
  if(type==='gif'){
    const samples=[],s=Math.min(1,200/Math.max(w,h)),k=Math.min(8,clip.frames)
    for(let i=0;i<k;i++)samples.push(rgba(frameCanvas(pr,clip,Math.floor(i*clip.frames/k),Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s)),bg)))
    gif=gifWriter(w,h,clip.fps,samples)
  }
  for(const frame of info.frames) {
    await step(frame.index)
    const cv=frameCanvas(pr,clip,frame.index,w,h,bg)
    if(type==='gif')gif.frame(frame.index,rgba(cv))
    else if(type==='atlas')atlas.getContext('2d').drawImage(cv,frame.x,frame.y)
    else files.push([name+'/'+name+'_'+String(frame.index).padStart(3,'0')+'.png',await png(cv)])
  }
  if(gif)files.push([name+'.gif',gif.finish()])
  if(atlas)files.push([info.image,await png(atlas)],[name+'.json',JSON.stringify(info,null,2)])
  return files
}
// Одна рамка обрезки для всех кадров детали сохраняет её положение в цикле.
async function layerAtlases(pr,clip,info,step,name) {
  const {frameWidth:w,frameHeight:h,columns,rows,padding:gap,count,origin,layers}=info
  const files=[],tile=surface(w,h),ctx=tile.getContext('2d',{willReadFrequently:true})
  const manifest={format:'spool-layers-v1',id:clip.id,name:clip.name,order:'back-to-front',transforms:'baked',
    canvas:{width:w,height:h},origin,fps:clip.fps,count,loop:true,columns,rows,padding:gap,blinks:clip.blinks||[],layers}
  let pass=0
  const render=(id,i)=>{
    ctx.clearRect(0,0,w,h)
    ctx.save();ctx.scale(w/pr.width,h/pr.height)
    drawLayer(ctx,poseAt(pr,clip,i),id)
    ctx.restore()
  }
  for(const [z,l] of layers.entries()){
    if(!drawable(l))continue
    let left=w,top=h,right=0,bottom=0
    for(let i=0;i<count;i++) {
      await step(pass++)
      render(l.id,i)
      const data=ctx.getImageData(0,0,w,h).data
      for(let y=0;y<h;y++){
        const start=y*w*4+3
        let x=0
        while(x<w&&!data[start+x*4])x++
        if(x===w)continue
        left=Math.min(x,left)
        x=w
        while(!data[start+(x-1)*4])x--
        right=Math.max(x,right)
        top=Math.min(top,y);bottom=Math.max(bottom,y+1)
      }
    }
    if(right<=left||bottom<=top){pass+=count;continue}
    const sw=right-left,sh=bottom-top,cw=sw+2*gap,ch=sh+2*gap
    const aw=cw*columns,ah=ch*rows
    if(aw>16384||ah>16384||aw*ah>65000000)throw Error('Атлас слоя слишком большой. Уменьшите масштаб.')
    const atlas=surface(aw,ah),ac=atlas.getContext('2d')
    for(let i=0;i<count;i++){
      await step(pass++)
      render(l.id,i)
      ac.drawImage(tile,left,top,sw,sh,(i%columns)*cw+gap,Math.floor(i/columns)*ch+gap,sw,sh)
    }
    const image='part_'+String(z).padStart(2,'0')+'_'+l.id+'.png'
    Object.assign(l,{image,frameWidth:sw,frameHeight:sh,width:aw,height:ah,offset:{x:left,y:top},
      origin:{x:round(origin.x-left),y:round(origin.y-top)}})
    files.push([name+'/'+image,await png(atlas)])
    atlas.width=atlas.height=1
  }
  if(!files.length)throw Error('В этом клипе нет видимых деталей внутри холста.')
  files.push([name+'/layers.json',JSON.stringify(manifest,null,2)])
  return files
}

const MAX_PIXELS=24000000, MAX_BYTES=64000000
const idOK=x=>typeof x==='string'&&/^[a-z][a-z0-9_]{0,39}$/i.test(x)&&!(x in Object.prototype)
const inRange=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
const validInt=(x,a,b)=>Number.isInteger(x)&&inRange(x,a,b)
const labelOK=x=>typeof x==='string'&&x.length<=70&&x.trim().length>0
const sizeOK=(w,h)=>validInt(w,16,4096)&&validInt(h,16,4096)
function assertFile(test,message='Повреждённый проект Spool. Проверьте файл.') {
  if(!test)throw Error(message)
}
function imageOK(src) {
  return typeof src==='string'&&src.length<=MAX_BYTES&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(src)
}
function upgradeProject(pr) {
  assertFile(Array.isArray(pr.layers)&&Array.isArray(pr.clips))
  const legacyFace=pr.layers.find(l=>l?.id==='face')
  if(legacyFace){
    assertFile(legacyFace.kind==='image')
    legacyFace.id=unusedId('image',pr.layers)
    for(const l of pr.layers)if(l.parent==='face')l.parent=legacyFace.id
    for(const c of pr.clips)if(c.tracks.face){
      c.tracks[legacyFace.id]=c.tracks.face;delete c.tracks.face
    }
  }
  const i=pr.layers.findIndex(l=>l?.id==='head'&&l.kind==='ink')
  if(i!==-1) {
    const head=pr.layers[i]
    const split=v=>{
      assertFile(Array.isArray(v)&&v.length===8)
      return atRest(0,0,0,1,1,...v.splice(5))
    }
    pr.layers.splice(i+1,0,{id:'face',name:'Мимика',kind:'ink',parent:'head',base:split(head.base),locked:!!head.locked})
    for(const c of pr.clips)if(c.tracks.head)c.tracks.face=c.tracks.head.map(k=>({...k,v:split(k.v)}))
  }
  pr.version=2
}
function validateProject(pr,legacy=false) {
  if(pr?.format==='spool'&&pr.version===1)upgradeProject(pr)
  if(pr?.format==='spool'&&pr.version===2)pr.version=3
  if(pr?.format==='spool'&&pr.version===3){
    assertFile(Array.isArray(pr.layers)&&Array.isArray(pr.clips))
    pr.bones=[]
    pr.version=4
    validateProject(pr,true)
    // В старых проектах пользователь мог занять ID будущей кости слоем или папкой.
    if(pr.layers.some(l=>l.id==='body'))for(const l of pr.layers.filter(l=>limbLink(l.id))){
      const prev=l.id
      l.id=unusedId(l.kind,pr.layers)
      for(const child of pr.layers){
        if(child.parent===prev)child.parent=l.id
        if(child.folder===prev)child.folder=l.id
      }
      for(const c of pr.clips)for(const map of [c.tracks,c.cloth]){
        if(map?.[prev]){map[l.id]=map[prev];delete map[prev]}
      }
    }
    initializeBones(pr)
  }
  assertFile(pr?.format==='spool'&&[4,5].includes(pr.version),'Нужен проект Spool версии 1–5.')
  assertFile(labelOK(pr.name)&&sizeOK(pr.width,pr.height))
  assertFile(Array.isArray(pr.layers)&&pr.layers.length<=81&&Array.isArray(pr.clips)&&inRange(pr.clips.length,1,48))
  const layers=new Map(),ids=new Set()
  let total=0,count=0
  function values(v,size,id) {
    if(id==='face')assertFile(Array.isArray(v)&&inRange(v[5],0,1)&&inRange(v[6],-14,14)&&inRange(v[7],0,1),'Некорректные параметры мимики.')
    assertFile(Array.isArray(v)&&v.length===size&&v.every(n=>inRange(n,-1e6,1e6))&&inRange(v[3],.0001,100)&&inRange(v[4],0,1))
  }
  for(const l of pr.layers) {
    assertFile(l&&idOK(l.id)&&!layers.has(l.id)&&labelOK(l.name))
    assertFile(l.ik===undefined&&l.limits===undefined)
    if(l.mountOnly!==undefined)assertFile(pr.version===5&&['head','footL','footR','handL'].includes(l.id)&&l.mountOnly===true)
    assertFile(l.folder==null||movable(l)&&idOK(l.folder),'Некорректная группа.')
    if(l.kind==='folder'){
      assertFile(l.parent===null&&!rig.some(r=>r[0]===l.id)&&l.pins===undefined)
      values(l.base,5)
    }else if(l.kind==='image'){
      assertFile(!rig.some(r=>r[0]===l.id)&&imageOK(l.src)&&validInt(l.width,1,8192)&&validInt(l.height,1,8192))
      total+=l.width*l.height
    }else{
      const r=rig.find(x=>x[0]===l.id)||(pr.version===5&&turnParts.find(x=>x[0]===l.id))
      assertFile(r&&l.parent===r[2]&&l.kind===(l.id==='root'?'group':'ink'))
      if(l.id==='skirt'){
        const spec=skirtMesh()
        if(l.pins===undefined)Object.assign(l,spec)
        assertFile(l.width===spec.width&&l.height===spec.height&&l.pivot?.[0]===spec.pivot[0]&&l.pivot?.[1]===spec.pivot[1])
      }else {
        assertFile(l.pins===undefined)
        values(l.base,atRest(...r[3]).length,l.id)
      }
    }
    if(canMesh(l)){
      assertFile(Array.isArray(l.pins)&&l.pins.length<=32&&Array.isArray(l.pivot)&&l.pivot.length===2&&l.pivot.every(n=>inRange(n,-8192,16384)))
      assertFile(validInt(l.density,4,40)&&inRange(l.falloff,.05,3))
      for(const p of l.pins)assertFile(p&&inRange(p.x,0,l.width)&&inRange(p.y,0,l.height))
      values(l.base,5+2*l.pins.length)
    }
    layers.set(l.id,l)
  }
  assertFile(total<=MAX_PIXELS,'Суммарный размер изображений превышает 24 мегапикселя.')
  if(pr.layers.some(l=>l.kind==='ink'||l.kind==='group'))assertFile(rig.every(r=>layers.has(r[0])))
  if(!legacy)validateBones(pr,layers,values)
  for(const l of controls(pr)) {
    ancestors(pr,l)
    let parent=l.parent,depth=0
    while(parent!==null) {
      assertFile(layers.has(parent)&&!['folder','target'].includes(layers.get(parent).kind)&&++depth<65,'Проверьте связи между слоями.')
      parent=layers.get(parent).parent
    }
  }
  arrange(pr)
  if(legacy)return pr
  for(const b of pr.bones)if(b.faceSet!==undefined)assertFile(b.faceSet===true&&Array.isArray(b.smart?.variants),'Повреждена дорожка мимики.')
  if(pr.expressions!==undefined)checkLooks(pr,pr.expressions)
  if(pr.bones.some(b=>b.smart!==undefined))validateSmart(pr,layers)
  for(const c of pr.clips){
    assertFile(c&&idOK(c.id)&&!ids.has(c.id)&&labelOK(c.name)&&validInt(c.frames,1,600)&&validInt(c.fps,1,60))
    ids.add(c.id)
    if(c.cloth!==undefined){
      assertFile(c.cloth&&typeof c.cloth==='object'&&!Array.isArray(c.cloth))
      for(const [id,t] of Object.entries(c.cloth)){
        assertFile(canMesh(layers.get(id))&&t&&typeof t.enabled==='boolean'&&['top','left','bottom','right'].includes(t.edge)&&
          inRange(t.inertia,0,150)&&inRange(t.delay,0,350)&&inRange(t.wave,0,100)&&validInt(t.cycles,1,12),'Проверьте настройки ткани для слоя '+id+'.')
      }
    }
    if(c.blinks!==undefined)assertFile(layers.has('face')&&Array.isArray(c.blinks)&&(!c.blinks.length||c.frames>=5)&&c.blinks.length<=c.frames&&
      c.blinks.every((x,i)=>validInt(x,0,c.frames-1)&&(i===0||c.blinks[i-1]<x)),'Неверные метки моргания.')
    assertFile(c.tracks&&typeof c.tracks==='object'&&!Array.isArray(c.tracks))
    for(const [id,track] of Object.entries(c.tracks)){
      assertFile(layers.has(id)&&Array.isArray(track)&&track.length<=c.frames)
      let prev=-1
      for(const k of track) {
        assertFile(k&&validInt(k.f,prev+1,c.frames-1)&&['ease','smooth','hold','linear'].includes(k.ease))
        values(k.v,layers.get(id).base.length,id)
        prev=k.f
        count++
      }
    }
  }
  assertFile(count<=100000,'Слишком много ключевых кадров.')
  return pr
}
function readURL(file) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onerror=()=>reject(Error('Не удалось прочитать файл.'))
    reader.onload=()=>resolve(reader.result)
    reader.readAsDataURL(file)
  })
}
async function prepareAsset(src) {
  if(bitmaps.has(src))return bitmaps.get(src).img
  assertFile(imageOK(src),'Поддерживаются изображения PNG, JPEG и WebP.')
  const img=new Image()
  img.src=src
  try{await img.decode()}catch{throw Error('Браузер не смог открыть изображение.')}
  assertFile(img.naturalWidth*img.naturalHeight<=MAX_PIXELS&&Math.max(img.naturalWidth,img.naturalHeight)<=8192,'Изображение крупнее 24 Мп или 8192 пикселей по стороне.')
  bitmaps.set(src,{img})
  return img
}
async function layerPixels(src,img,trim,originalBytes=Infinity){
  const w=img.naturalWidth,h=img.naturalHeight
  let left=0,top=0,width=w,height=h
  if(src.startsWith('data:image/webp;')||src.startsWith('data:image/png;')){
    const cv=surface(w,h),ctx=cv.getContext('2d')
    ctx.drawImage(img,0,0)
    // Пустые поля общих холстов не нужны сетке. Центр детали возвращаем в исходные координаты.
    if(trim){
      const data=ctx.getImageData(0,0,w,h).data
      let x0=w,y0=h,x1=-1,y1=-1
      for(let i=3;i<data.length;i+=4)if(data[i]){
        const pixel=(i-3)/4,x=pixel%w,y=Math.floor(pixel/w)
        x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
      }
      if(x1>=0){
        left=Math.max(0,x0-1);top=Math.max(0,y0-1)
        width=Math.min(w,x1+2)-left;height=Math.min(h,y1+2)-top
      }
    }
    const cut=width<w||height<h
    const out=cut?surface(width,height):cv
    if(cut)out.getContext('2d').drawImage(cv,-left,-top)
    const flat=await png(out)
    if(cut||flat.size<=originalBytes*1.2||src.startsWith('data:image/webp;')){
      src=await readURL(flat)
      await prepareAsset(src)
    }
  }
  return {src,width,height,x:left+(width-w)/2,y:top+(height-h)/2}
}
async function prepareProject(pr) {
  validateProject(pr)
  for(const l of pr.layers)if(l.kind==='image'){
    const img=await prepareAsset(l.src)
    assertFile(img.naturalWidth===l.width&&img.naturalHeight===l.height,'Размер слоя не совпадает с изображением.')
  }
  return pr
}
function unusedId(prefix,items) {
  let i=1
  while(items.some(l=>l.id===prefix+i))i++
  return prefix+i
}
function emptyProject(name,width,height) {
  return {format:'spool',version:4,name,width,height,layers:[],bones:[],clips:[{id:'clip1',name:'Анимация 1',fps:24,frames:24,tracks:{}}]}
}
function poseClip(pr,source,f,name) {
  const clip={id:unusedId('clip',pr.clips),name,frames:source.frames,fps:source.fps,tracks:{}}
  const pose=poseAt(pr,source,f)
  for(const l of controls(pr)){
    const n=pose[l.id],v=authored(n).slice()
    if(l.id==='face'&&n.display)v[5]=clamp(v[5]+n.display[5]-n.v[5],0,1)
    setKey(clip,l.id,0,v)
  }
  return clip
}
function changeBlink(clip,from,to) {
  const blinks=clip.blinks??=[]
  assertFile(to===null||clip.frames>=5,'Для моргания нужен клип от пяти кадров.')
  if(from!==null)assertFile(blinks.includes(from),'Моргание не найдено.')
  if(to!==null)assertFile(validInt(to,0,clip.frames-1)&&!blinks.includes(to),'Выберите свободный кадр.')
  if(from!==null)blinks.splice(blinks.indexOf(from),1)
  if(to!==null)blinks.push(to)
  blinks.sort((a,b)=>a-b)
}
function setDuration(clip,n) {
  const old=clip.frames
  if(n===old)return
  if(clip.blinks?.length){
    const times=clip.blinks.map(t=>Math.min(n-1,Math.round(t*n/old)))
    assertFile(n>=5&&new Set(times).size===times.length,'Слишком мало кадров для всех морганий.')
    clip.blinks=times
  }
  for(const track of Object.values(clip.tracks)){
    if(track.length>n)throw Error('Ключей больше, чем кадров. Сначала удалите часть ключей.')
    let prev=-1
    for(let i=0;i<track.length;i++){
      const k=track[i]
      k.f=clamp(Math.round(k.f*n/old),prev+1,n-track.length+i)
      prev=k.f
    }
  }
  clip.frames=n
}
function allowedParents(pr,l){
  return controls(pr).filter(p=>{
    if(p.kind==='folder'||p.kind==='target'||l.skin)return false
    for(let cur=p;cur;cur=byID(pr,cur.parent))if(cur===l)return false
    return true
  })
}
function reparent(pr,l,id,pose) {
  if(id===l.parent)return
  if(id&&!allowedParents(pr,l).some(p=>p.id===id))throw Error('Нельзя создать круговую связь.')
  const basis=l.kind==='bone'?'world':'raw'
  const a=pose[l.parent]?.[basis]||atRest(),b=pose[id]?.[basis]||atRest()
  for(const v of layerValues(pr,l)) {
    const [x,y]=local(b,...point(a,v[0],v[1]))
    v[0]=x;v[1]=y;v[2]+=a[2]-b[2];v[3]*=a[3]/b[3]
  }
  l.parent=id
}
function autoMotion(pr,l,id,source,frame) {
  const clip=poseClip(pr,source,frame,motions[id].name)
  Object.assign(clip,motions[id],{fps:24})
  const w=l.width,h=l.height
  if(!l.pins.length){
    const src=pixels(l)
    let x0=w,y0=h,x1=0,y1=0
    for(let i=3;i<src.length;i+=4)if(src[i]>64) {
      const x=((i-3)/4)%w,y=Math.floor(i/(4*w))
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
    }
    if(x1<=x0||y1<=y0)throw Error('В слое нет видимых пикселей.')
    const points=[[.5,.16],[.5,.42],[.5,.66],[.24,.55],[.76,.55],[.38,.94],[.62,.94]]
    for(const [x,y] of points)addPin(pr,l,x0+(x1-x0)*x,y0+(y1-y0)*y)
  }
  const base=sample(source.tracks[l.id],frame,source.frames,l.base)
  const bins=id==='idle'?6:Math.min(clip.frames,10)
  for(let i=0;i<bins;i++){
    const f=Math.round(i*clip.frames/bins),t=f*2*Math.PI/clip.frames,v=base.slice()
    l.pins.forEach((p,j)=>{
      if(p.fixed)return
      const x=p.x/w-.5,y=p.y/h,leg=y>.70,arm=Math.abs(x)>.16&&y>.32
      const phase=t+(x<0?0:Math.PI),run=id==='run',amplitude=run?1.4:1
      const sway=Math.sin(t),bounce=Math.cos(2*t),stride=Math.cos(phase)
      let dx,dy
      if(id==='idle'){
        dx=w*(1-y)*.012*sway;dy=h*(1-y)*.022*Math.cos(t)
      }else if(leg){
        dx=w*stride*.13*amplitude;dy=-h*Math.max(0,-Math.sin(phase))*.085*amplitude
      }else if(arm){
        dx=-w*stride*.095*amplitude;dy=h*(.022*bounce-.025*Math.abs(stride))*amplitude
      }else{
        dx=w*(.009*sway+(run?.085:0))*(1-y);dy=h*.026*amplitude*bounce
      }
      v[5+j*2]+=dx;v[6+j*2]+=dy
    })
    setKey(clip,l.id,f,v)
  }
  return clip
}

// Пресеты хранят значения, ключи получают независимую копию.
const defaultLooks=[
  {name:'Покой',eyes:1,gaze:0,smile:0},
  {name:'Зажмуриться',eyes:0,gaze:0,smile:.5},
  {name:'Улыбка',eyes:1,gaze:5,smile:1}
]
const looksOf=pr=>pr.expressions??defaultLooks
const faceValues=p=>[p.eyes,p.gaze,p.smile]
function checkLooks(pr,list){
  assertFile(byID(pr,'face')?.kind==='ink','В проекте нет слоя мимики.')
  assertFile(Array.isArray(list)&&list.length<=64,'В библиотеке помещается до 64 выражений.')
  const names=new Set()
  for(const p of list){
    assertFile(p&&labelOK(p.name)&&p.name===p.name.trim()&&p.name.length<=48&&!names.has(p.name.toLowerCase()),'Дайте выражению уникальное название до 48 символов.')
    assertFile(inRange(p.eyes,0,1)&&inRange(p.gaze,-14,14)&&inRange(p.smile,0,1),'Проверьте параметры выражения.')
    names.add(p.name.toLowerCase())
  }
}
function storeLook(pr,prev,p){
  const list=looksOf(pr).slice()
  if(prev==null&&p)list.push(p)
  else{
    const i=list.findIndex(q=>q.name===prev)
    assertFile(i>=0,'Выражение не найдено.')
    if(p)list[i]=p
    else list.splice(i,1)
  }
  checkLooks(pr,list)
  pr.expressions=list
}
const canTimeEdit=(pr,l)=>l&&!l.hidden&&editable(pr,l)&&!ancestors(pr,l).some(a=>a.hidden)
function placeLook(pr,c,f,p){
  const l=byID(pr,'face')
  assertFile(canTimeEdit(pr,l),'Сначала покажите и разблокируйте слой мимики.')
  assertFile(validInt(f,0,c.frames-1),'Укажите кадр внутри клипа.')
  const v=sample(c.tracks.face,f,c.frames,l.base)
  v.splice(5,3,...faceValues(p))
  if(f&&!c.tracks.face?.length)setKey(c,'face',0,l.base)
  setKey(c,'face',f,v)
}
// План проверяется целиком до записи. Для предпросмотра копируем только затронутые дорожки.
function timeEdit(pr,c,items,offset,copy=false,swap=false){
  const selectedSet=new Set(items.map(({k})=>k))
  assertFile(items.length&&selectedSet.size===items.length&&Number.isInteger(offset),'Проверьте список ключей и сдвиг.')
  const changed=new Map(),result=[]
  for(const {id,k} of items){
    if(!changed.has(id)){
      const l=byID(pr,id)
      assertFile(canTimeEdit(pr,l),'Покажите и разблокируйте выбранные дорожки.')
      const keys=c.tracks[id]||[]
      changed.set(id,{l,keys:new Map(keys.map(a=>[a.f,a])),track:keys.filter(a=>copy||!selectedSet.has(a))})
    }
    const {l,keys,track}=changed.get(id),f=k.f+offset
    assertFile(k.v.length===l.base.length,'Изменилась структура слоя «'+l.name+'». Скопируйте ключи заново.')
    assertFile(copy||keys.get(k.f)===k,'Выбранный ключ уже изменился.')
    assertFile(validInt(f,0,c.frames-1),'Не помещается в клип. Выберите кадр ближе к середине.')
    const other=keys.get(f)
    if(other&&(copy||!selectedSet.has(other))){
      assertFile(swap&&!copy&&items.length===1,'Кадр '+(f+1)+' занят на дорожке «'+l.name+'». Выберите свободное место.')
      track[track.indexOf(other)]={...other,f:k.f}
    }
    const next={...k,f,v:copy?k.v.slice():k.v}
    track.push(next)
    result.push({id,k:next})
  }
  const tracks={...c.tracks}
  for(const [id,{track}] of changed)tracks[id]=track.sort((a,b)=>a.f-b.f)
  return {tracks,result}
}
// Каждый набор картинок — одна обычная дорожка переключаемой кости, общая для HTML и экспортёров.
function addFaceSet(pr,id,name,parts,parent){
  const b=addBone(pr,id,name,null,pr.width*.08,pr.height*(.14+.06*(pr.bones.filter(b=>b.faceSet).length%12)),pr.width*.05)
  b.faceSet=true
  setSmart(pr,b,{variants:[]})
  addLooks(pr,b,parts,parent)
  return b
}
function addLooks(pr,b,parts,parent){
  assertFile(b?.faceSet&&canTimeEdit(pr,b),'Нужна разблокированная дорожка мимики.')
  const list=b.smart.variants
  assertFile(Array.isArray(parts)&&parts.length&&parts.length+list.length<=64,'Выберите рисунки. На дорожке помещается до 64 выражений.')
  const used=new Set(pr.bones.flatMap(l=>l.smart?.variants?.flatMap(v=>v.members)||[]))
  const names=new Set(list.map(q=>q.name))
  for(const part of parts){
    const l=byID(pr,part)
    assertFile(l?.kind==='image'&&!used.has(l.id)&&canTimeEdit(pr,l),'Выберите разные видимые рисунки, свободные от других переключателей.')
    used.add(l.id)
    if(parent!=null){
      assertFile(!parts.includes(parent)&&!l.skin,'Используйте отдельную родительскую деталь.')
      reparent(pr,l,parent,restPose(pr))
    }
    const source=l.name.replace(/^\d+[-_. ]+/,'').trim()||l.name
    let name=source,index=2
    while(names.has(name))name=source.slice(0,64)+' '+index++
    names.add(name)
    const angle=list.length?list.at(-1).angle+5:0
    assertFile(angle<=360,'Нет свободного угла. Проверьте пороги в Vitruvian Bones.')
    list.push({name,angle,members:[l.id]})
  }
  fitLookLimits(b)
}
function fitLookLimits(b){
  const list=b.smart.variants
  b.limits=[Math.min(0,list[0].angle),Math.max(5,list.at(-1).angle)]
}
function placeVariant(pr,c,b,name,f,span){
  const part=b?.smart?.variants?.find(p=>p.name===name)
  assertFile(b?.faceSet&&part&&canTimeEdit(pr,b),'Выберите выражение на доступной дорожке мимики.')
  assertFile(validInt(f,0,c.frames-1),'Кадр вне клипа.')
  const track=c.tracks[b.id],before=sample(track,f,c.frames,b.base),empty=!track?.length
  if(span!==undefined){
    assertFile(validInt(span,1,c.frames-1)&&f+span<c.frames,'Не хватает кадров для возврата. Выберите более ранний кадр.')
    assertFile(!track?.some(k=>k.f>f&&k.f<=f+span),'В отрезке уже есть ключ. Выберите другой кадр.')
    assertFile(activeVariant(b.smart.variants,before[2])!==part,'Выберите другое выражение для короткой смены.')
    setKey(c,b.id,f+span,before,'hold')
  }
  if(f&&empty)setKey(c,b.id,0,b.base,'hold')
  const v=before.slice()
  v[2]=part.angle
  setKey(c,b.id,f,v,'hold')
}

// Shared data model. Art input and rendering call the browser canvas only when needed.
const names=smartKeys
const opFields={
  clip:['id','name from frame frames fps'],
  retime:['clip','frames fps name'],
  image:['id file','name x y rotation scale opacity parent pivot folder trim'],
  layer:['layer','name hidden locked parent pivot falloff density rigid order folder above below'],
  group:['id','name folder layers pivot'],
  ungroup:['layer',''],
  batch:['clip set','targets'],
  bone:['id length','name parent x y rotation limits'],
  smart:['layer rules',''],
  editBone:['layer','name parent length x y rotation limits'],
  removeBone:['layer',''],
  ik:['layer','target weight bend stretch'],
  removeIK:['layer',''],
  skin:['layer bones',''],
  weights:['layer bone x y radius value','strength'],
  pin:['layer x y','fixed'],
  editPin:['layer index fixed',''],
  removePin:['layer index',''],
  preset:['id motion','layer name from frame'],
  blink:['clip','from to'],
  expression:['name eyes gaze smile','replace'],
  removeExpression:['name',''],
  applyExpression:['clip frame name','layer duration'],
  faceSet:['id name parts','parent'],
  addExpressions:['layer parts','parent'],
  shiftKeys:['clip targets offset','copy'],
  cloth:['clip layer','enabled edge inertia delay wave cycles'],
  keys:['clip layer keys',''],
  removeKey:['clip layer frame',''],
  removeClip:['clip','']
}
function requireThat(value,reason) {if(!value)throw Error(reason)}
function objectWith(o,required,optional=''){
  requireThat(o&&typeof o==='object'&&!Array.isArray(o),'Expected an object')
  const fields=(required+' '+optional).split(' ').filter(Boolean)
  for(const k of required.split(' ').filter(Boolean))requireThat(Object.hasOwn(o,k),'Missing field: '+k)
  for(const k of Object.keys(o))requireThat(fields.includes(k),'Unknown field: '+k)
}
function clipOf(pr,id) {
  const c=pr.clips.find(c=>c.id===id)
  requireThat(c,'Unknown clip: '+id)
  return c
}
function layerOf(pr,id) {
  const l=byID(pr,id)
  requireThat(l,'Unknown layer: '+id)
  return l
}
function checkFrame(c,t) {requireThat(validInt(t,0,c.frames-1),'Frame must be 0..'+(c.frames-1)+' in '+c.id)}
const channels=smartChannels
function props(l,v) {
  const obj=Object.fromEntries(channels(l).map((k,i)=>[k,round(v[i])]))
  if(canMesh(l))obj.pins=l.pins.map((p,j)=>[round(v[5+j*2]),round(v[6+j*2])])
  return obj
}
function inspect(pr){
  validateProject(pr)
  return {expressions:byID(pr,'face')?looksOf(pr):[],name:pr.name,width:pr.width,height:pr.height,version:pr.version,
    bones:boneHierarchy(pr).map(({l,parent})=>({id:l.id,name:l.name,kind:l.kind,parent,controlParent:l.parent,base:props(l,l.base),
      length:l.length,limits:l.limits,ik:l.ik,smart:l.smart,faceSet:l.faceSet,locked:!!l.locked})),
    layers:pr.layers.map(l=>({id:l.id,name:l.name,kind:l.kind,parent:l.parent,folder:folderOf(pr,l),locked:!!l.locked,hidden:!!l.hidden,
      ...(l.skin?{skin:{bones:l.skin.bones,vertices:l.skin.weights.length}}:{}),
      base:props(l,l.base),...(canMesh(l)?{width:l.width,height:l.height,pivot:l.pivot,pins:l.pins,density:l.density,falloff:l.falloff,rigid:l.rigid}:{})})),
    clips:pr.clips.map(c=>({id:c.id,name:c.name,frames:c.frames,fps:c.fps,seconds:round(c.frames/c.fps),blinks:c.blinks||[],cloth:c.cloth||{},
      keys:Object.fromEntries(Object.entries(c.tracks).map(([id,t])=>[id,t.map(k=>k.f)]))}))}
}
function meshStats(n) {
  const {vertices,triangles,xs,ys}=meshAt(n)
  const reversed=triangles.filter(folded)
  return {cols:xs.length,rows:ys.length,foldedTriangles:reversed.length,
    maxOffset:round(Math.max(...vertices.map(v=>Math.hypot(v.x-v.u,v.y-v.t))))}
}
function pose(pr,clip,frame) {
  const c=clipOf(pr,clip)
  checkFrame(c,frame)
  const nodes=poseAt(pr,c,frame)
  return {clip,frame,layers:Object.fromEntries(controls(pr).map(l=>{
    const n=nodes[l.id],key=keyAt(c,l.id,frame)
    return [l.id,{local:props(l,visibleValues(n)),...(l.id==='face'?{authoredEyes:round(n.v[5])}:{}),world:props({id:'world'},n.world),
      ...(l.kind==='bone'?{tip:tipOf(n).map(round)}:{}),...(n.input?{authored:props(l,n.input)}:{}),...(n.angle!==undefined?{angle:round(n.angle),variant:n.variant}:{}),...(n.inactive?{inactive:true}:{}),...(n.goal?{goal:n.goal.slice(0,2).map(round)}:{}),
      ...(canMesh(l)?{mesh:meshStats(n)}:{}),ease:key?.ease??null}]
  }))}
}
function changeKeys(pr,l,c,keys) {
  requireThat(editable(pr,l),'Layer is locked: '+l.id)
  requireThat(Array.isArray(keys)&&keys.length&&keys.length<=c.frames,'Provide between 1 and '+c.frames+' keys')
  const seen=new Set()
  const changes=keys.map(k=>{
    const labels=channels(l)
    objectWith(k,'frame',labels.join(' ')+' ease'+(canMesh(l)?' pins':''))
    checkFrame(c,k.frame)
    requireThat(!seen.has(k.frame),'Duplicate frame in keys: '+k.frame)
    seen.add(k.frame)
    const v=sample(c.tracks[l.id],k.frame,c.frames,l.base)
    labels.forEach((name,i)=>{
      if(Object.hasOwn(k,name)){
        requireThat(Number.isFinite(k[name]),name+' must be a number')
        v[i]=k[name]
      }
    })
    if(k.ease!==undefined)requireThat(['smooth','linear','ease','hold'].includes(k.ease),'Unknown easing')
    if(k.pins!==undefined){
      requireThat(k.pins&&typeof k.pins==='object'&&!Array.isArray(k.pins),'pins must map pin index to [dx,dy]')
      for(const [idx,offset] of Object.entries(k.pins)){
        const j=Number(idx)
        requireThat(String(j)===idx&&validInt(j,0,l.pins.length-1),'Unknown pin index: '+idx)
        requireThat(!l.pins[j].fixed,'Pin '+j+' is fixed')
        requireThat(Array.isArray(offset)&&offset.length===2&&offset.every(Number.isFinite),'Expected pin offsets [dx,dy]')
        v[5+2*j]=offset[0];v[6+2*j]=offset[1]
      }
    }
    if(l.id==='face')requireThat(inRange(v[5],0,1)&&inRange(v[7],0,1)&&inRange(v[6],-14,14),'eyes and smile use 0..1, gaze uses -14..14')
    return [k.frame,v,k.ease]
  })
  for(const [f,v,e] of changes)setKey(c,l.id,f,v,e)
}
function batchKeys(pr,c,o) {
  const all=o.targets===undefined
  const targets=all?Object.fromEntries(controls(pr).filter(l=>editable(pr,l)&&!l.hidden&&!ancestors(pr,l).some(g=>g.hidden)&&c.tracks[l.id]?.length).map(l=>[l.id,'all'])):o.targets
  requireThat(targets&&typeof targets==='object'&&!Array.isArray(targets)&&Object.keys(targets).length,'Choose at least one track with keys')
  requireThat(o.set&&typeof o.set==='object'&&!Array.isArray(o.set)&&Object.keys(o.set).length&&!Object.hasOwn(o.set,'frame'),'Provide properties to set')
  for(const [id,which] of Object.entries(targets)){
    const l=layerOf(pr,id)
    requireThat(editable(pr,l)&&!l.hidden&&!ancestors(pr,l).some(g=>g.hidden),'Hidden or locked layer: '+id)
    const frames=which==='all'?c.tracks[id]?.map(k=>k.f):which
    requireThat(Array.isArray(frames)&&frames.length&&frames.every(f=>keyAt(c,id,f)),'Select existing keys on '+id)
    changeKeys(pr,l,c,frames.map(frame=>({frame,...o.set})))
  }
}
function setPivot(pr,l,pivot) {
  requireThat(l.kind==='image'&&Array.isArray(pivot)&&pivot.length===2&&pivot.every(Number.isFinite),'Image pivot must be [x,y]')
  changePivot(pr,l,...pivot)
}
function retime(c,o){
  if(Object.hasOwn(o,'name'))c.name=o.name
  if(Object.hasOwn(o,'fps'))c.fps=o.fps
  if(Object.hasOwn(o,'frames')){
    requireThat(validInt(o.frames,1,600),'frames must be 1..600')
    setDuration(c,o.frames)
  }
}
async function processOps(pr,ops,assets={}) {
  validateProject(pr)
  requireThat(Array.isArray(ops)&&ops.length<=1000,'ops must be an array of up to 1000 operations')
  if(typeof document!=='undefined')await prepareProject(pr)
  for(const [index,o] of ops.entries())try {
    requireThat(typeof o?.op==='string'&&Object.hasOwn(opFields,o.op),'Unknown operation')
    const [needed,extra]=opFields[o.op]
    objectWith(o,'op '+needed,extra)
    const c=Object.hasOwn(o,'clip')?clipOf(pr,o.clip):null
    const l=Object.hasOwn(o,'layer')?layerOf(pr,o.layer):null
    if(o.op==='clip'||o.op==='preset') {
      requireThat(idOK(o.id)&&o.id!=='all'&&!pr.clips.some(k=>k.id.toLowerCase()===o.id.toLowerCase()),'Clip ID is invalid or already used: '+o.id)
      const src=Object.hasOwn(o,'from')?clipOf(pr,o.from):pr.clips[0]
      const f=o.frame??0
      checkFrame(src,f)
      let dest
      if(o.op==='preset'){
        requireThat(Object.hasOwn(motions,o.motion),'Use idle, walk or run')
        if(l) {
          requireThat(l.kind==='image'&&editable(pr,l),'Image preset needs an unlocked image layer')
          dest=autoMotion(pr,l,o.motion,src,f)
        }else {
          requireThat(pr.layers.some(l=>l.id==='root'),'Specify an image layer for the preset')
          dest=makeClip(o.motion,pr.layers)
        }
      }else if(Object.hasOwn(o,'frame'))dest=poseClip(pr,src,f,o.name||o.id)
      else if(o.from)dest=structuredClone(src)
      else dest={frames:24,fps:24,tracks:{}}
      dest.id=o.id;dest.name=o.name??o.id
      retime(dest,o)
      pr.clips.push(dest)
    }else if(o.op==='retime')retime(c,o)
    else if(o.op==='batch')batchKeys(pr,c,o)
    else if(o.op==='bone'){
      const b=addBone(pr,o.id,o.name??o.id,o.parent??null,o.x,o.y,o.length,o.rotation)
      if(o.limits!=null)b.limits=o.limits
    }else if(o.op==='editBone')setBone(pr,l,o)
    else if(o.op==='smart')setSmart(pr,l,o.rules)
    else if(o.op==='removeBone')removeBone(pr,l)
    else if(o.op==='ik')setIK(pr,l,o,restPose(pr))
    else if(o.op==='removeIK'){
      requireThat(editable(pr,l),'Layer is locked')
      removeIK(pr,l)
    }else if(o.op==='skin')bindSkin(pr,l,o.bones)
    else if(o.op==='weights'){
      requireThat(editable(pr,l),'Layer is locked')
      paintWeights(l,o.bone,o.x,o.y,o.radius,o.value,o.strength)
    }
    else if(o.op==='group'){
      requireThat(o.layers===undefined||Array.isArray(o.layers),'layers must be a list of layer IDs')
      const items=(o.layers||[]).map(id=>layerOf(pr,id))
      requireThat(items.every(item=>editable(pr,item)),'A group member is locked')
      if(o.folder!=null)requireThat(editable(pr,layerOf(pr,o.folder)),'Target group is locked')
      createFolder(pr,o.id,o.name??o.id,o.folder??null,items,o.pivot)
    }else if(o.op==='ungroup'){
      requireThat(editable(pr,l),'Group is locked')
      dissolveFolder(pr,l)
    }else if(o.op==='image'){
      requireThat(idOK(o.id)&&!byID(pr,o.id)&&!rig.some(a=>a[0]===o.id),'Invalid or duplicate image ID')
      requireThat(o.trim===undefined||typeof o.trim==='boolean','trim must be boolean')
      const src=assets[index],img=await prepareAsset(src)
      const pixels=o.trim?await layerPixels(src,img,true):{src,width:img.naturalWidth,height:img.naturalHeight}
      const image=newImage(o.id,o.name??o.id,pixels.src,pixels.width,pixels.height,pr.width,pr.height)
      if(o.trim){
        image.base=atRest(pr.width/2+pixels.x,pr.height/2+pixels.y)
        if(src!==pixels.src&&!pr.layers.some(l=>l.src===src))bitmaps.delete(src)
      }
      if(Object.hasOwn(o,'parent')&&o.parent!==null)image.parent=layerOf(pr,o.parent).id
      if(Object.hasOwn(o,'pivot')){
        requireThat(Array.isArray(o.pivot)&&o.pivot.length===2&&o.pivot.every(Number.isFinite),'Invalid pivot')
        image.pivot=o.pivot.slice()
      }
      names.forEach((key,j)=>{if(Object.hasOwn(o,key))image.base[j]=o[key]})
      pr.layers.push(image)
      if(o.folder!=null){
        requireThat(editable(pr,layerOf(pr,o.folder)),'Target group is locked')
        placeLayer(pr,image,o.folder)
      }
    }else if(o.op==='layer'){
      if(['parent','pivot','density','falloff','rigid'].some(k=>Object.hasOwn(o,k)))requireThat(editable(pr,l),'Layer is locked')
      for(const name of ['name','hidden','locked','density','falloff','rigid'])if(Object.hasOwn(o,name)){
        if(['rigid','hidden','locked'].includes(name))requireThat(typeof o[name]==='boolean',name+' must be boolean')
        if(['rigid','density','falloff'].includes(name))requireThat(canMesh(l),'Mesh settings require an image or skirt')
        l[name]=o[name]
      }
      if(Object.hasOwn(o,'pivot'))setPivot(pr,l,o.pivot)
      if(Object.hasOwn(o,'parent')){
        requireThat(l.kind==='image'&&(o.parent===null||idOK(o.parent)),'Only images can change parents')
        reparent(pr,l,o.parent,poseAt(pr,pr.clips[0],0))
      }
      if(['folder','above','below','order'].some(k=>Object.hasOwn(o,k))){
        requireThat(editable(pr,l),'Layer is locked')
        requireThat(['order','above','below'].filter(k=>Object.hasOwn(o,k)).length<=1,'Use just one ordering operation')
        let ref=o.above!==undefined?layerOf(pr,o.above):o.below!==undefined?layerOf(pr,o.below):null
        const target=Object.hasOwn(o,'folder')?o.folder:(ref||l).folder??null
        requireThat(target===null||idOK(target)&&editable(pr,layerOf(pr,target)),'Invalid or locked group')
        let above=o.below===undefined
        if(o.order!==undefined){
          const peers=pr.layers.filter(p=>movable(p)&&p!==l&&(p.folder||null)===target)
          requireThat(validInt(o.order,0,peers.length),'Use a zero-based sibling index, back to front')
          ref=peers[o.order]||null;above=false
        }
        placeLayer(pr,l,target,ref,above)
      }
    }else if(['pin','editPin','removePin'].includes(o.op)){
      requireThat(canMesh(l)&&editable(pr,l),'Choose an unlocked image layer or skirt')
      if(Object.hasOwn(o,'fixed'))requireThat(typeof o.fixed==='boolean','fixed must be boolean')
      if(o.op==='pin'){
        requireThat(l.pins.length<32&&inRange(o.x,0,l.width)&&inRange(o.y,0,l.height),'Pin outside the image or pin limit exceeded')
        requireThat(!l.pins.some(p=>Math.hypot(o.x-p.x,o.y-p.y)<.01),'Duplicate pin location')
        addPin(pr,l,o.x,o.y);l.pins.at(-1).fixed=!!o.fixed
      }else{
        requireThat(validInt(o.index,0,l.pins.length-1),'Pin index not found')
        if(o.op==='editPin')l.pins[o.index].fixed=o.fixed
        else removePin(pr,l,o.index)
      }
    }else if(o.op==='cloth'){
      requireThat(canMesh(l)&&editable(pr,l),'Choose an unlocked image layer or skirt')
      const {op,layer,clip,...settings}=o
      setCloth(c,l.id,settings)
    }else if(o.op==='expression'){
      const {name,eyes,gaze,smile}=o
      storeLook(pr,o.replace,{name,eyes,gaze,smile})
    }else if(o.op==='removeExpression'){
      storeLook(pr,o.name,null)
    }else if(o.op==='faceSet'){
      addFaceSet(pr,o.id,o.name,o.parts,o.parent)
    }else if(o.op==='addExpressions'){
      addLooks(pr,l,o.parts,o.parent)
    }else if(o.op==='applyExpression'&&l){
      placeVariant(pr,c,l,o.name,o.frame,o.duration)
    }else if(o.op==='applyExpression'){
      requireThat(o.duration===undefined,'duration needs a named layer')

      const p=looksOf(pr).find(a=>a.name===o.name)
      requireThat(p,'Unknown expression: '+o.name)
      placeLook(pr,c,o.frame,p)
    }else if(o.op==='shiftKeys'){
      requireThat(o.targets&&typeof o.targets==='object'&&!Array.isArray(o.targets)&&(!Object.hasOwn(o,'copy')||typeof o.copy==='boolean'),'Provide targets and optional boolean copy')
      const items=Object.entries(o.targets).flatMap(([id,frames])=>{
        layerOf(pr,id)
        const keys=frames==='all'?c.tracks[id]:Array.isArray(frames)&&frames.map(f=>keyAt(c,id,f))
        requireThat(keys?.length&&keys.every(Boolean),'Select existing keys on '+id)
        return keys.map(k=>({id,k}))
      })
      c.tracks=timeEdit(pr,c,items,o.offset,o.copy).tracks
    }else if(o.op==='blink'){
      requireThat(editable(pr,layerOf(pr,'face')),'Layer is locked: face')
      requireThat(o.from!=null||o.to!=null,'Supply from, to or both')
      changeBlink(c,o.from??null,o.to??null)
    }else if(o.op==='keys')changeKeys(pr,l,c,o.keys)
    else if(o.op==='removeKey') {
      const k=keyAt(c,l.id,o.frame)
      requireThat(k&&editable(pr,l),'No editable key at the specified frame')
      c.tracks[l.id].splice(c.tracks[l.id].indexOf(k),1)
    }else if(o.op==='removeClip'){
      requireThat(pr.clips.length>1,'Keep at least one clip')
      pr.clips.splice(pr.clips.indexOf(c),1)
    }
    validateProject(pr)
  } catch(e) {throw Error('ops['+index+'] '+(o?.op||'?')+': '+e.message)}
  return pr
}
function create(source) {
  objectWith(source,'preset','width height name frames fps')
  requireThat(['klepa','turn','empty'].includes(source.preset),'Expected preset klepa, turn or empty')
  const pr=source.preset==='turn'?makeTurnMaid():source.preset==='klepa'?makeMaid():emptyProject(source.name??'Spool',source.width??512,source.height??512)
  if(source.preset!=='empty')requireThat(['width','height','frames','fps'].every(k=>source[k]===undefined),'Klepa uses its own stage and clips. Use retime to change timing.')
  if(source.name!==undefined)pr.name=source.name
  if(source.preset==='empty')retime(pr.clips[0],source)
  return validateProject(pr)
}
let loaded,blobs=[]
async function load(pr,ops,assets){
  loaded=await processOps(pr,ops,assets)
  return ops.length?loaded:null
}
async function generate(setup) {
  const files=isRigFormat(setup.type)?await rigFiles(loaded,setup.clips,setup.scale,undefined,setup.type):
    await renderFiles(loaded,clipOf(loaded,setup.clip),setup,()=>{})
  blobs=files.map(([,b])=>b instanceof Blob?b:new Blob([b]))
  return files.map(([file],i)=>[file,blobs[i].size])
}
async function readChunk(index,offset,length) {
  const blob=blobs[index].slice(offset,offset+length)
  return (await readURL(blob)).split(',')[1]
}
return {inspect,create,pose,processOps,validateProject,clipOf,checkFrame,objectWith,requireThat,opFields,load,generate,readChunk,layerExport,isRigFormat}

}
import fs from 'node:fs/promises'
import {constants,existsSync,accessSync} from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
const engine=studioEngine()
const {requireThat:check,objectWith:shape}=engine
const maxBytes=64000000
function browserPath() {
  const w=process.platform==='win32'
  const names=w?['chrome.exe','msedge.exe','chromium.exe']:['chromium','google-chrome','google-chrome-stable','chromium-browser','microsoft-edge','chrome']
  const list=process.env.SPOOL_CHROME?[process.env.SPOOL_CHROME]:[
    ...[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean).flatMap(p=>['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe'].map(s=>path.join(p,s))),
    ...['Google Chrome','Chromium','Microsoft Edge'].map(s=>'/Applications/'+s+'.app/Contents/MacOS/'+s),
    ...(process.env.PATH||'').split(path.delimiter).filter(path.isAbsolute).flatMap(dir=>names.map(n=>path.join(dir,n)))
  ]
  return list.find(p=>{try{if(!path.isAbsolute(p))return false;accessSync(p,constants.X_OK);return true}catch{return false}})
}
async function renderer(fn) {
  const exe=browserPath()
  check(exe,'Install Chromium, Chrome or Edge, or set SPOOL_CHROME to its absolute executable path')
  const profile=await fs.mkdtemp(path.join(os.tmpdir(),'spool-render-'))
  const browser=spawn(exe,['--headless','--remote-debugging-pipe','--user-data-dir='+profile,
    '--no-first-run','--disable-default-apps','--disable-extensions','--disable-component-update',
    '--disable-background-networking','--disable-sync','--no-default-browser-check','--disable-dev-shm-usage',
    '--no-startup-window','--password-store=basic','--force-color-profile=srgb'],{stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true})
  let stderr='',message='',id=0,sessionId,stopped=false
  const pending=new Map()
  const finished=new Promise(resolve=>{browser.once('close',resolve);browser.once('error',resolve)})
  function fail(error) {
    stopped=true
    for(const {reject} of pending.values())reject(error)
    pending.clear()
  }
  browser.stderr.on('data',chunk=>stderr=(stderr+chunk).slice(-700))
  browser.on('error',fail)
  browser.on('exit',()=>fail(Error('Chromium stopped. Check the browser and permissions. '+stderr.trim())))
  browser.stdio[3].on('error',fail)
  browser.stdio[4].on('error',fail)
  browser.stdio[4].setEncoding('utf8')
  browser.stdio[4].on('data',data=>{
    message+=data
    let end
    while((end=message.indexOf('\0'))!==-1){
      const raw=message.slice(0,end);message=message.slice(end+1)
      if(!raw)continue
      let response
      try {response=JSON.parse(raw)}catch{fail(Error('Invalid response from renderer'));return}
      const p=pending.get(response.id)
      if(p){
        pending.delete(response.id)
        if(response.error)p.reject(Error(response.error.message))
        else p.resolve(response.result)
      }
    }
  })
  function call(method,params={},browserCommand=false) {
    check(!stopped,'Renderer unavailable')
    const n=++id
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{pending.delete(n);reject(Error('Renderer timed out at '+method))},180000)
      pending.set(n,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}})
      browser.stdio[3].write(JSON.stringify({id:n,method,params,sessionId:browserCommand?undefined:sessionId})+'\0')
    })
  }
  function value(response) {
    if(response.exceptionDetails)throw Error(response.exceptionDetails.exception?.description?.split('\n')[0]||response.exceptionDetails.text)
    return response.result
  }
  try {
    const {targetId}=await call('Target.createTarget',{url:'about:blank'})
    sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
    // The renderer only receives bundled code. Project data travels as typed arguments.
    const {objectId}=value(await call('Runtime.evaluate',{expression:'('+studioEngine.toString()+')()'}))
    const invoke=async (name,...args)=>{
      const result=await call('Runtime.callFunctionOn',{objectId,
        functionDeclaration:'function(name,...args){return this[name](...args)}',
        arguments:[name,...args].map(value=>({value})),awaitPromise:true,returnByValue:true})
      return value(result).value
    }
    return await fn(invoke)
  } finally {
    if(!stopped)browser.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0')
    const timeout=setTimeout(()=>browser.kill(),3500)
    await finished
    clearTimeout(timeout)
    await fs.rm(profile,{force:true,recursive:true,maxRetries:4,retryDelay:150}).catch(()=>{})
  }
}

const docs={
  version:5,
  units:'Frames are zero-based. Pixels right/down in parent coordinates. Degrees clockwise. Scale and opacity are factors, 1 = 100%.',
  source:'Path to .spool or {preset:"klepa"}, {preset:"turn"} or {preset:"empty",name?,width?,height?,fps?,frames?}. Empty starts with clip1.',
  ids:'ASCII letter then 0–39 letters, digits or _. Use an existing ID only for edits. The ID all is reserved for exports.',
  recipe:{source:{preset:'klepa'},ops:[
    {op:'clip',id:'nod',from:'idle',frame:0,frames:24,fps:24},
    {op:'keys',layer:'head',clip:'nod',keys:[{frame:0,rotation:-3},{frame:12,rotation:10}]},
    {op:'keys',layer:'face',clip:'nod',keys:[{frame:12,smile:.85}]},
    {op:'blink',clip:'nod',to:10}],
    exports:[{clip:'nod',format:'gif',scale:.75,background:'#f2efe7'}]},
  ops:Object.fromEntries(Object.entries(engine.opFields).map(([k,[req,opt]])=>[k,{required:req,optional:opt}])),
  semantics:[
    'clip with from copies all keys. Add frame to start from just one pose. Without from or frame use the original layer bases.',
    'Use retime to adjust frames, fps or name of an existing clip. Frames 1..600. FPS 1..60. Keys keep their relative timing.',
    'Each keys item needs frame. Omitted channels sample the old track at that frame, before the operation. Use explicit keys including frame 0. Curves wrap.',
    'image embeds a PNG, JPEG or WebP. For PNGs exported from the same canvas set trim:true, use the source canvas size for the project, and omit x/y/scale to retain the original placement. Set the pivot in pixels of the resulting trimmed image. Parent is a layer ID or null. X and Y locate the pivot.',
    'faceSet makes an independent switching track from parts (ordered array of image IDs, first is the default). addExpressions adds images to a faceSet layer. Optional parent binds the images. applyExpression with layer writes a hold key by variant name. Optional duration restores the prior choice after N frames if free. inspect lists variant names on bones.',
    'expression creates a named face preset with eyes/independent smile in 0..1 and gaze in -14..14. Optional replace names a preset to edit. applyExpression writes the preset at one frame without changing blink events or transforms. removeExpression keeps existing keys. inspect lists expressions.',
    'shiftKeys takes targets such as {head:[0,8],body:"all"}, a signed integer offset in frames, and optional boolean copy. A collision or overflow rejects the whole edit. Blinks use their own op.',
    'blink on the face layer: to adds an event, from removes it, from and to move it. Times denote the first fully closed frame. Minimum clip length is 5. Pose reports visible eyes and authoredEyes.',
    'cloth applies to one clip on skirt or image. On first use it defaults to enabled. edge top/bottom/left/right fixes the first sixth. Inertia and wave are percentages, delay is in milliseconds. cycles is 1..12 per clip. Fixed pins damp cloth locally. Moving pins add keyframed offsets. Inspect gives settings. Pose provides mesh statistics.',
    'pin adds a control in native image pixels, by insertion order from index 0. Pin offsets are native pixels too. Use editPin to toggle fixed and removePin to delete.',
    'The skirt uses a 168 x 84 mesh, pivot [88,9]. Add pins and key their offsets as on an image. Face belongs to head and follows its drawing order.',
    'batch writes an absolute set to existing keys only. Omit targets to use all visible unlocked tracks, or supply a map of layer IDs to arrays of frame indices or "all".',
    'group creates a transform folder. Supply an ID, optional name, folder, layers array and pivot [x,y] in canvas units. Folder tracks transform their contents after rig solving. ungroup removes the folder and its keys but retains children.',
    'bone creates a joint along +X in parent space, with optional limits [min,max] in degrees. Omit x and y to start at the parent tip. editBone changes the rest pose and offsets existing keys. Null removes limits. Use keys and batch to animate FK rotation or a goal like any layer. Inspect lists bones, pose reports their world origins and tips.',
    'ik on the second of two bones creates a target with a new ID. Animate that ID in canvas pixels. bend is 1 or -1, weight 0 = FK and 1 = IK. stretch is boolean. Change settings with another ik op. Set weight 0 to turn off IK on the built-in forearmL, forearmR, shinL or shinR. Their target controls are handL, handR, footL and footR.',
    'Use layer parent to attach a rigid image to one bone. For a flexible image use skin with a list of bones to replace the rigid parent and generate normalized weights in rest pose. An empty list unbinds. weights paints a circular brush in image pixels, value and strength are 0..1. Four influences maximum per vertex.',
    'layer folder is a group ID or null. above or below references a sibling in the desired folder. They also move a layer across folders. Animation parent is independent of folder. Order is a zero-based sibling index, back to front. Mesh falloff is 0.05..3 times the long side and density is 4..40. rigid is boolean.',
    'smart replaces one bone’s rules. Set rules to null to remove them. poses and variants are sorted by angle in degrees. Each pose has {angle, changes:{id:{x,y,rotation,scale,opacity,eyes,gaze,smile,ribbon,pins:{"0":[dx,dy]}}}}. All properties are optional offsets, e.g. scale 0.2 adds 20 percentage points. At least two poses allow interpolation. Missing offsets are zero. Each variant has {angle,name,members:[rootIds...]}. The last threshold reached is active, with descendants. Key the bone rotation using keys. Use hold easing for discrete changes.',
    'preset adds idle, walk or run on the built-in rig, or a two-legged motion for a supplied image layer. Without pins it will add seven.'
  ],
  smart:{op:'smart',layer:'gesture',rules:{poses:[{angle:0,changes:{}},{angle:60,changes:{fingers:{rotation:-8}}}],
    variants:[{angle:0,name:'Fist',members:['fist']},{angle:30,name:'Palm',members:['palm']}]}},
  turn:'Use preset turn. Example smart replaces gesture rules. Each list allows 64 unique angles (-360..360) in ascending order. Variant names must be unique on a bone. Use inspect to preserve existing rules. Verify the turn clip at frame 48 with pose. The authored field precedes corrections. local includes them, world includes parent motion and visibility.',
  batch:{op:'batch',clip:'idle',targets:{head:[0,8,16]},set:{scale:1.2}},
  skeleton:[{op:'bone',id:'upper',x:100,y:200,length:80},{op:'bone',id:'lower',parent:'upper',length:65,rotation:25},
    {op:'ik',layer:'lower',target:'grip',bend:1},{op:'keys',clip:'clip1',layer:'grip',keys:[{frame:0,x:215,y:210},{frame:12,x:160,y:300}]}],
  group:{op:'group',id:'front',name:'Front',layers:['head','antenna','handL'],pivot:[240,190]},
  cloth:{enabled:'boolean',edge:'top | left | bottom | right',inertia:'0..150',delay:'0..350 ms',wave:'0..100',cycles:'integer 1..12'},
  key:{frame:'integer',x:'number',y:'number',rotation:'degrees',scale:'0.0001..100',opacity:'0..1',ease:'smooth | linear | ease | hold',
    face:'eyes and smile 0..1, gaze -14..14',bow:'ribbon in degrees',image:{pins:{0:[2,-10]}}},
  export:{clip:'id | all',format:'frame | frames | atlas | layers | godot | blender | gif | all',frame:'only for frame',scale:'0.0625..4',columns:'1..600',padding:'0..32',background:'transparent | #RRGGBB'},
  layers:'layers exports cropped transparent atlases with offsets, parent links, folders and order in <clip>/layers.json. Transforms are baked. all includes the flat atlas, frames and GIF. Request layers or godot separately.',
  blender:'blender writes Blender/rig.json, packed-source PNGs and import_spool.py. Run the script with Blender 5 to get an editable armature, one Action per clip, live pose drivers and shape keys. No spritesheets.',
  godot:'godot writes one live Skeleton2D rig with Bone2D joints, textured Polygon2D meshes, procedural gait, IK and a clock in AnimationPlayer. No sprite sheets. Copy spool/ to res://. The scale controls texture density only. Use a transparent background and omit padding and columns.',
  outputs:'run writes project.spool and exports. render writes exports. Use a new output path. Files are never overwritten.'
}
async function resolvePath(base,name,root,write=false) {
  check(typeof name==='string'&&name.trim()&&!name.includes('\0'),'Path is required')
  if(root)check(!path.isAbsolute(name),'Use a path relative to the MCP root')
  const p=path.resolve(base,name)
  if(root) {
    const inside=x=>{const r=path.relative(root,x);return r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r)}
    check(inside(p),'Path outside the MCP root')
    const real=await fs.realpath(write?path.dirname(p):p)
    check(inside(real),'Linked path outside the MCP root')
    return write?path.join(real,path.basename(p)):real
  }
  return p
}
async function readSmall(p,limit=maxBytes) {
  const info=await fs.stat(p)
  check(info.isFile()&&info.size<=limit,'Expected a file no larger than '+limit+' bytes: '+p)
  return fs.readFile(p)
}
async function jsonFile(p) {
  let data
  if(p==='-'){
    const buffers=[]
    let bytes=0
    for await(const chunk of process.stdin){bytes+=chunk.length;check(bytes<=maxBytes,'JSON input too large');buffers.push(chunk)}
    data=Buffer.concat(buffers)
  }else data=await readSmall(p)
  try{return JSON.parse(data.toString('utf8').replace(/^\uFEFF/,''))}catch(e){throw Error('Invalid JSON: '+p+' ('+e.message+')')}
}
async function sourceProject(source,base,root) {
  if(typeof source==='string'){
    check(/\.spool$/i.test(source),'Source must be a .spool file')
    const p=await resolvePath(base,source,root)
    return engine.validateProject(await jsonFile(p))
  }
  return engine.create(source)
}
async function inputs(pr,ops,base,root) {
  check(Array.isArray(ops)&&ops.length<=1000,'Provide an array of up to 1000 operations')
  const assets={}
  let total=JSON.stringify(pr).length
  for(const [i,o] of ops.entries())if(o?.op==='image'){
    check(typeof o.file==='string'&&/\.(png|jpe?g|webp)$/i.test(o.file),'Use a PNG/JPEG/WebP file')
    const p=await resolvePath(base,o.file,root)
    const data=await readSmall(p,44000000)
    const mime=data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':
      data[0]===255&&data[1]===216?'jpeg':data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP'?'webp':''
    check(mime,'Invalid image: '+o.file)
    total+=Math.ceil(data.length/3)*4
    check(total<=59000000,'Inputs exceed the project size limit')
    assets[i]='data:image/'+mime+';base64,'+data.toString('base64')
  }
  return assets
}
function setups(pr,exports) {
  check(Array.isArray(exports)&&exports.length<=100,'exports must contain at most 100 items')
  let pixels=0
  const list=[]
  for(const request of exports){
    shape(request,'','clip format scale frame background columns padding')
    const {format='godot',clip='all',scale=1,frame=0,padding=0,background='transparent'}=request
    check(['atlas','frames','gif','frame','layers','godot','blender','all'].includes(format),'Unknown export format')
    check(Number.isFinite(scale)&&scale>=.0625&&scale<=4,'scale must be 0.0625..4')
    check(Number.isInteger(padding)&&padding>=0&&padding<=32,'padding must be 0..32')
    check(background==='transparent'||typeof background==='string'&&/^#[a-f0-9]{6}$/i.test(background),'Use transparent or #RRGGBB for background')
    check(!engine.layerExport(format)||background==='transparent','Layer and rig exports need a transparent background')
    check(format==='frame'||request.frame===undefined,'--frame requires --format frame')
    const clips=clip==='all'?pr.clips:[engine.clipOf(pr,clip)]
    if(engine.isRigFormat(format)){
      check(!padding&&request.columns===undefined,'Skeleton export does not use atlas padding or columns')
      let rig=list.find(j=>j.type===format)
      if(!rig){rig={type:format,scale,clips:[]};list.push(rig)}
      check(scale===rig.scale,'Use one scale per skeleton export')
      for(const c of clips)if(!rig.clips.includes(c.id))rig.clips.push(c.id)
      continue
    }
    const w=Math.max(1,Math.round(pr.width*scale)),h=Math.max(1,Math.round(pr.height*scale))
    check(w*h<=24500000,'Frame too large')
    for(const c of clips){
      const cols=request.columns??Math.ceil(Math.sqrt(c.frames*h/w))
      check(Number.isInteger(cols)&&cols>=1&&cols<=600,'columns must be 1..600')
      for(const type of format==='all'?['atlas','frames','gif']:[format]){
        if(type==='frame')engine.checkFrame(c,frame)
        if(type==='gif')check(w*h<=3000000&&w*h*c.frames<=100000000,'GIF too large. Lower scale.')
        pixels+=w*h*(type==='frame'?1:c.frames)*(engine.layerExport(type)?pr.layers.filter(l=>l.kind==='ink'||l.kind==='image').length:1)
        check(pixels<=550000000,'Job too large, lower the scale or split the exports')
        list.push({type,clip:c.id,name:c.id,w,h,cols:Math.min(cols,c.frames),gap:padding,bg:background==='transparent'?null:background,frame})
      }
    }
  }
  return list
}
async function putFile(dest,bytes) {
  check(/\.spool$/i.test(dest),'Project output must have a .spool extension')
  check(bytes.length<=maxBytes,'Project exceeds 64 MB')
  await fs.writeFile(dest,bytes,{flag:'wx'})
}
async function outputFolder(dest,fn){
  check(!existsSync(dest),'Output exists, choose a new directory: '+dest)
  const temp=await fs.mkdtemp(path.join(path.dirname(dest),'.spool-'))
  try {
    const result=await fn(temp)
    check(!existsSync(dest),'Output directory already exists')
    await fs.rename(temp,dest)
    return result
  } catch(e){await fs.rm(temp,{recursive:true,force:true});throw e}
}
async function getBytes(invoke,index,size) {
  const pieces=[]
  for(let off=0;off<size;off+=3000000){
    const p=await invoke('readChunk',index,off,3000000)
    pieces.push(Buffer.from(p,'base64'))
  }
  const file=Buffer.concat(pieces)
  check(file.length===size,'Incomplete image from renderer')
  return file
}
async function runJob(job,base,root=null) {
  const {command,source,ops=[],exports=[],out}=job
  const p=await sourceProject(source,base,root)
  if(command==='inspect')return engine.inspect(p)
  if(command==='pose')return engine.pose(p,job.clip,job.frame)
  const dest=command==='preview'?null:await resolvePath(base,out,root,true)
  if(dest)check(!existsSync(dest),'Output already exists: '+out)
  const assets=await inputs(p,ops,base,root)
  const visualOps=ops.some(o=>o?.op==='image'||o?.op==='preset'&&o.layer)
  const needCanvas=visualOps||exports.length>0
  async function execute(invoke) {
    let pr=p
    if(!visualOps)pr=await engine.processOps(p,ops)
    if(invoke){
      const edited=await invoke('load',pr,visualOps?ops:[],assets)
      if(visualOps)pr=engine.validateProject(edited)
    }
    const jobs=setups(pr,exports)
    const bytes=Buffer.from(JSON.stringify(pr))
    if(command==='preview'){
      const [spec]=jobs
      const [[,size]]=await invoke('generate',spec)
      return (await getBytes(invoke,0,size)).toString('base64')
    }
    const result={out,clips:pr.clips.map(c=>c.id),files:[]}
    if(command==='init'||command==='apply') {
      await putFile(dest,bytes);result.files.push(out)
      return result
    }
    return outputFolder(dest,async folder=>{
      if(command==='run'){
        await putFile(path.join(folder,'project.spool'),bytes)
        result.files.push('project.spool')
      }
      for(const j of jobs){
        const entries=await invoke('generate',j)
        for(const [i,[file,size]] of entries.entries()){
          const expected=j.type==='blender'?
            /^Blender\/(rig\.json|import_spool\.py|art\/[a-zA-Z0-9_]+\.png)$/.test(file):j.type==='godot'?
            /^(project\.godot|demo\.(gd|tscn)|spool\/(Character\.tscn|Spool(Rig|Motion|Mesh|Goal)\.gd|art\/[a-zA-Z0-9_]+\.png))$/.test(file):
            /^[a-zA-Z0-9_/-]+\.(png|gif|json)$/.test(file)&&!path.isAbsolute(file)
          check(expected,'Unexpected renderer file name')
          const data=await getBytes(invoke,i,size)
          const target=path.join(folder,file)
          await fs.mkdir(path.dirname(target),{recursive:true})
          await fs.writeFile(target,data,{flag:'wx'})
          result.files.push(file)
        }
      }
      return result
    })
  }
  return needCanvas?renderer(execute):execute(null)
}

const str={type:'string',minLength:1},frameNumber={type:'integer',minimum:0}
const sourceSchema={description:'A relative .spool path or a template such as {"preset":"klepa"}, {"preset":"turn"} or {"preset":"empty"}.',
  oneOf:[str,{type:'object',properties:{preset:{enum:['klepa','turn','empty']},name:str,width:{type:'integer'},height:{type:'integer'},frames:{type:'integer'},fps:{type:'integer'}},required:['preset'],additionalProperties:false}]}
const opSchema={type:'array',maxItems:1000,items:{type:'object',properties:{op:{enum:Object.keys(engine.opFields)}},required:['op']},description:'Ordered edits. Call spool_schema for fields and examples.'}
const exportSchema={type:'array',maxItems:100,items:{type:'object',properties:{clip:str,format:{enum:['frame','frames','gif','atlas','layers','godot','blender','all']},
  scale:{type:'number',minimum:.0625,maximum:4},columns:{type:'integer'},padding:{type:'integer'},frame:frameNumber,background:str},additionalProperties:false}}
function tool(name,description,properties,required,read=false) {
  return {name:'spool_'+name,description,inputSchema:{type:'object',properties,required,additionalProperties:false},
    annotations:{readOnlyHint:read,destructiveHint:false,openWorldHint:false}}
}
const tools=[
  tool('schema','Get the animation recipe grammar, coordinate system, limits and examples. Start here.',{},[],true),
  tool('inspect','List bones, smart rules, variants, IK, skin bindings, layers, base transforms, pins, clips, blinks, FPS and zero-based key times.',{source:sourceSchema},['source'],true),
  tool('pose','Sample local and world transforms, driver angles, active variants, inactive branches and mesh status at one zero-based frame.',{source:sourceSchema,clip:str,frame:frameNumber},['source','clip','frame'],true),
  tool('create','Save an editable .spool project from the built-in maid or an empty canvas.',{source:sourceSchema,out:str},['source','out']),
  tool('apply','Apply JSON operations and write a new .spool file. Source is preserved.',{source:sourceSchema,ops:opSchema,out:str},['source','ops','out']),
  tool('preview','Return a rendered PNG as image content for visual checks. No project files are created.',{source:sourceSchema,clip:str,frame:frameNumber,scale:{type:'number'},background:str},['source','clip','frame'],true),
  tool('render','Export Godot 4 skeletons, Blender armature packages, atlases, layers, PNGs or GIFs into a new directory.',{source:sourceSchema,exports:exportSchema,out:str},['source','exports','out']),
  tool('run','Build project.spool and optional exports from a recipe, inside a new directory. Paths are relative to the configured root.',{source:sourceSchema,ops:opSchema,exports:exportSchema,out:str},['source','out'])
]
async function toolCall(params,root){
  const tool=tools.find(t=>t.name===params?.name)
  if(!tool)throw Error('Unknown tool')
  const args=params.arguments??{},schema=tool.inputSchema
  shape(args,schema.required.join(' '),Object.keys(schema.properties).join(' '))
  const name=tool.name.slice(6)
  if(args.exports!==undefined)check(Array.isArray(args.exports)&&args.exports.length<=100,'Expected an array of exports')
  if(name==='render')check(args.exports.length>0,'Request at least one export')
  if(name==='preview'){
    const {source,clip,frame,scale=.75,background='#f2efe7'}=args
    const data=await runJob({command:name,source,exports:[{format:'frame',frame,clip,scale,background}]},root,root)
    return {content:[{type:'image',mimeType:'image/png',data}]}
  }
  const obj=name==='schema'?docs:await runJob({command:name==='create'?'init':name,...args},root,root)
  return {content:[{type:'text',text:JSON.stringify(obj)}]}
}
async function mcp(rootDir){
  check(rootDir,'Use mcp --root DIR to set the MCP workspace')
  const root=await fs.realpath(rootDir)
  check((await fs.stat(root)).isDirectory(),'MCP root must be an existing directory')
  const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
  const rl=createInterface({input:process.stdin,crlfDelay:Infinity})
  const send=response=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...response})+'\n')
  let ready=false
  for await(const line of rl) {
    if(!line.trim())continue
    let req
    try{req=JSON.parse(line)}catch{send({id:null,error:{code:-32700,message:'Parse error'}});continue}
    if(!req||req.jsonrpc!=='2.0'||typeof req.method!=='string'){send({id:null,error:{code:-32600,message:'Invalid request'}});continue}
    const {method,id,params}=req
    if(id===undefined)continue
    try {
      let result
      if(method==='initialize') {
        result={protocolVersion:versions.includes(params?.protocolVersion)?params.protocolVersion:versions[0],capabilities:{tools:{listChanged:false}},
          serverInfo:{name:'spool',version:'5.0.0'},instructions:'Call spool_schema first. Files are relative to the configured workspace. Choose a fresh output name.'}
        ready=true
      }else if(method==='ping')result={}
      else if(!ready){send({id,error:{code:-32002,message:'Initialize first'}});continue}
      else if(method==='tools/list')result={tools}
      else if(method==='tools/call'){
        if(!tools.some(t=>t.name===params?.name)){send({id,error:{code:-32602,message:'Unknown tool'}});continue}
        try{result=await toolCall(params,root)}
        catch(e){result={isError:true,content:[{type:'text',text:e.message}]}}
      }else{send({id,error:{code:-32601,message:'Method not found'}});continue}
      send({id,result})
    }catch(e){send({id,error:{code:-32603,message:e.message}})}
  }
}

const help=`Spool 5.0 · offline 2D animation tools · Node.js 18+
  node spool.mjs doctor
  node spool.mjs schema
  node spool.mjs init --preset klepa|turn|empty --out character.spool
  node spool.mjs inspect character.spool
  node spool.mjs pose character.spool --clip walk --frame 5
  node spool.mjs apply character.spool ops.json --out edited.spool
  node spool.mjs render character.spool --clip all --format godot --out rig
  node spool.mjs render character.spool --clip all --format blender --out scene
  blender -b --factory-startup --python-exit-code 1 -P scene/Blender/import_spool.py -- character.blend
  node spool.mjs render character.spool --clip all --format atlas --out build
  node spool.mjs run recipe.json --out build
  node spool.mjs mcp --root /absolute/workspace

init: --name TEXT, empty also takes --width 512 --height 512 --fps 24 --frames 24
render: --clip ID|all --format frame|frames|atlas|layers|godot|blender|gif|all --scale 1 --padding 0
        Defaults to a Godot 4 rig with every clip. Omit columns and padding for rigs.
        --background transparent|#RRGGBB --columns N, --frame N for frame
Use - for JSON on stdin (apply/run). Output paths must be new, parent must exist.
Read schema for recipes and operations. JSON frame indices start at 0.
Image import and rendering use a local headless Chromium, Chrome or Edge.
Set SPOOL_CHROME to an absolute executable path if automatic detection fails.`
async function main(argv){
  const [cmd,...rest]=argv
  if(!cmd||cmd==='help'||cmd==='--help'||cmd==='-h'){console.log(help);return}
  const args=[],flags={}
  for(let i=0;i<rest.length;i++) {
    const token=rest[i]
    if(!token.startsWith('--')){args.push(token);continue}
    const field=token.slice(2),val=rest[++i]
    check(/^[a-z]+$/.test(field)&&!(field in flags)&&val!==undefined&&!val.startsWith('--'),'Invalid or duplicate option: '+token)
    flags[field]=['frame','frames','fps','width','height','columns','padding','scale'].includes(field)?Number(val):val
    if(typeof flags[field]==='number')check(Number.isFinite(flags[field]),'Invalid number: '+token)
  }
  const formats={
    doctor:[0,'',''],schema:[0,'',''],mcp:[0,'root',''],
    init:[0,'preset out','width height name frames fps'],inspect:[1,'',''],pose:[1,'clip frame',''],
    apply:[2,'out',''],run:[1,'out',''],render:[1,'out','clip format frame columns padding scale background']
  }
  check(Object.hasOwn(formats,cmd),'Unknown command. Run node spool.mjs help')
  const [n,required,opts]=formats[cmd]
  check(args.length===n,'Expected '+n+' positional arguments for '+cmd)
  shape(flags,required,opts)
  if(cmd==='mcp')return mcp(flags.root)
  if(cmd==='schema')return docs
  if(cmd==='doctor')return {node:process.version,browser:browserPath()||null,renderAvailable:!!browserPath(),version:docs.version}
  const {out,...params}=flags,cwd=process.cwd()
  let base=cwd,job={source:args[0]}
  if(cmd==='init')job.source=params
  if(cmd==='pose')Object.assign(job,params)
  if(cmd==='render')job.exports=[params]
  if(cmd==='run'||cmd==='apply'){
    const spec=args.at(-1),obj=await jsonFile(spec)
    if(spec!=='-')base=path.dirname(path.resolve(spec))
    if(cmd==='run'){
      shape(obj,'source','ops exports')
      if(obj.exports!==undefined)check(Array.isArray(obj.exports),'exports must be an array')
      job=obj
    }else{
      job.source=path.resolve(args[0])
      job.ops=obj
    }
  }
  return runJob({...job,command:cmd,out:out?path.resolve(out):undefined},base)
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  process.stdout.on('error',e=>{if(e.code!=='EPIPE')throw e})
  try {
    const result=await main(process.argv.slice(2))
    if(result!==undefined)process.stdout.write(JSON.stringify(result,null,2)+'\n')
  } catch(e) {
    process.stderr.write(JSON.stringify({error:e.message||String(e)})+'\n')
    process.exitCode=1
  }
}
export {runJob,docs}
