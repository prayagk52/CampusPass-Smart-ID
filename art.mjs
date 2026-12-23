const paths={
  simulator:'M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3m-1-4h20',
  attendance:'M8 2v4m8-4v4M3 9h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm4 11 2 2 4-4',
  students:'M2 20v-1.5A4.5 4.5 0 0 1 6.5 14h5a4.5 4.5 0 0 1 4.5 4.5V20M9 10.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 1 0 0 7.5Zm7-7a3.7 3.7 0 0 1 0 7M18.5 14a4.5 4.5 0 0 1 3.5 4.5V20',
  library:'M12 6C9 3.8 6 3.5 2 4.5V19q5-1.7 10 1.2Q17 17.3 22 19V4.5Q17 3 12 6Zm0 0v14',
  architecture:'M9 3h6v5H9zM2 16h6v5H2zm14 0h6v5h-6zM12 8v4M5 16v-4h14v4',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9.3 9a2.8 2.8 0 1 1 4.5 2.1c-1 .7-1.8 1.1-1.8 2.4m0 3h.01',
  reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  calendar:'M8 2v4m8-4v4M3 9h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
  down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6', x:'m6 6 12 12M6 18 18 6',
  check:'m5 12 4.5 4.5L19 7',valid:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7.8 12l2.8 2.8 5.6-5.6',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6.8V12l3.5 2',
  missed:'M21.9 10.5A10 10 0 1 0 11 22M12 7v5l-3.5 2M16 16l5 5m0-5-5 5',
  pin:'M20 10c0 5.8-8 12-8 12s-8-6.2-8-12a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  entry:'M13 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5M3 12h12m-5-5 5 5-5 5',
  exit:'M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m-1-8h12m-5-5 5 5-5 5',
  shield:'M12 2C9 4 6 5 3.5 5.5v6Q4 19 12 22q8-3 8.5-10.5v-6Q16 4.8 12 2ZM8.5 12l2.5 2.5 5-5',
  proxy:'M12 2C9 4 6 5 3.5 5.5v6Q4 19 12 22q8-3 8.5-10.5v-6Q16 4.8 12 2Zm0 6v4m0 3h.01',
  duplicate:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM15.5 5V4q0-1.5-2-1.5h-9q-2 0-2 2v9q0 2 1.5 2h1',
  card:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Zm1 12q3-4 6 0M8 12a2 2 0 1 1 0-4 2 2 0 1 1 0 4Zm6-2h5m-5 4h4',
  reader:'M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3m0 8v3a1 1 0 0 1-1 1h-3m-8 0H5a1 1 0 0 1-1-1v-3m4-5q.8 1 0 2m3-4q2 3 0 6m3-8q3 5 0 10',
  face:'M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3M9 9v1m6-1v1m-6 5q3 3 6 0',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9h.01',
  plus:'M12 5v14M5 12h14',minus:'M5 12h14',
  grad:'M1.5 9 12 4l10.5 5L12 14Zm4.5 2.5V17q6 4 12 0v-5.5m4-2v7',
  university:'m2 8 10-5.5L22 8H2Zm3 3v7m4.7-7v7m4.6-7v7m4.7-7v7M2 21h20',
  nfc:'M4 9.3q1.45 2.7 0 5.4M8.3 7q2.8 5 0 10M12.6 4.8q4 7.2 0 14.4M17 2.6q5.2 9.4 0 18.8',
  play:'M6 5.2a1.3 1.3 0 0 1 2-1.1l11 6.8a1.3 1.3 0 0 1 0 2.2L8 19.9a1.3 1.3 0 0 1-2-1.1Z',
  log:'M3 12h4l3-8 4 16 3-8h4',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5',
  db:'M4 6c0-5 16-5 16 0S4 11 4 6Zm0 0v12c0 5 16 5 16 0V6M4 12c0 5 16 5 16 0',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  flask:'M9 3h6m-5 0v6l-6 9a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3l-6-9V3M8 13h8',
  adjust:'M3 6h3m4 0h11M3 17h10m4 0h4M6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm7 11a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z'
}
export const icon=(name,size=20)=>'<svg class="icon" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
export const logo='<svg aria-hidden="true" width="39" height="39" viewBox="0 0 40 40"><rect x="2" y="8" width="30" height="24" rx="6" transform="rotate(-18 17 20)" fill="#9395ff"/><rect x="7" y="10" width="32" height="25" rx="6" fill="#5046ef" stroke="white" stroke-width="1.6"/><path d="M16 20.8q1 1.8 0 3.6m4-6q2.4 4.2 0 8.4m4-10.5q3.6 6.3 0 12.6m4-14.4q4.6 8.1 0 16.2" stroke="white" fill="none" stroke-linecap="round" stroke-width="2.2"/></svg>'

// Original vector portraits for the simulated cardholders.
export function face(i){
  const [bg,skin,hair,shirt,girl,glasses]=[
    ['#dceaff','#da905d','#202134','#fafcff',0,0],
    ['#ffdfc7','#bd7447','#352331','#e57260',1,0],
    ['#cbefea','#b06d4c','#231e2f','#326478',0,1],
    ['#f4d6fc','#e5a574','#281c34','#94599e',1,1],
    ['#fee9ba','#cf8957','#38252b','#493db3',0,0],
    ['#ffdce2','#ac6648','#1f2737','#457cb0',1,0],
    ['#b7e4ff','#db875f','#352738','#fbf6e6',1,1],
    ['#dddafe','#d28b63','#282032','#257668',0,1]
  ][i]
  return `<svg aria-hidden="true" class="portrait" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <path fill="${bg}" d="M0 0h100v100H0z"/>
    ${girl?`<path d="M15 95C19 68 9 40 24 19 39-1 72 2 80 31c5 15 0 41 8 64Z" fill="${hair}"/>`:''}
    <path fill="${shirt}" d="M3 105Q5 86 18 82L40 74H60L82 82Q96 85 98 105Z"/>
    <path fill="${skin}" d="M40 58h20v18l-10 13-10-13Z"/>
    <path d="M40 65q9 12 20 3v-7H40Z" fill="#75281f" opacity=".36"/>
    <path fill="${skin}" d="M26 41q-8-4-6 6t8 8c2 8 14 18 23 18 10 0 21-10 22-18q7 0 8-9t-6-5V28C74 4 25 5 26 32Z"/>
    <path fill="#fff1c9" opacity=".16" d="M37 31Q28 62 47 71c14 4 27-10 26-22V28Z"/>
    <path fill="#b8523f" opacity=".5" d="M22 45q5-1 4 6m52-6q-4-2-5 6"/>
    <g fill="${hair}">
    ${girl?`<path d="M25 51q-16-28 8-40t36 3q19 12 6 37-2-19-11-22l-9-10Q47 33 27 35Z"/>`:
    `<path d="M26 48c-1-12-10-19-1-28-5-3-4-8-4-8 2 3 6 3 11 0C46 3 58 1 67 9q10 0 12 8l-5-1c8 7 4 19 0 32l-3-4q2-16-7-19c-6 4-22 11-32 7l4-4-5 1q-4 5-3 14Z"/>
    <path fill="#fff" opacity=".095" d="M25 22C41 19 53 1 66 13 53 8 42 29 25 22M74 18l-7-4q6 0 7 4"/>`}
    <ellipse cx="40" cy="46" rx="2.1" ry="2.85"/><ellipse cx="61.5" cy="46" rx="2.1" ry="2.85"/></g>
    <path d="M34 40q5-3.5 11-1.5M56 38.5Q62 36 67 40" fill="none" stroke="${hair}" stroke-linecap="round" stroke-width="2.5"/>
    <path d="M50 46l-2 7 4 1" fill="none" stroke="#944638" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M43.5 58q8 3 15-.5-7 10-15 .5" fill="#fff" stroke="#733326" stroke-width="1.25" stroke-linejoin="round"/>
    ${glasses?'<path d="M31 43q-2 12 9 11 8-1 7-11Zm23 0q-1 11 9 11 9-1 8-11Zm-7 2h7" stroke="#1e253b" fill="none" stroke-width="2"/>':''}
    ${girl?'<path fill="none" stroke="#ffe079" stroke-width="3" d="M25 54v5m51-5v5"/>':
    `<path fill="#142968" opacity=".18" d="m38 72-8 6 11 16 9-5 10 5 10-16-8-6-12 16Z"/>
    <path fill="${shirt}" d="m39 70-8 7 10 14 9-4 10 4 10-14-9-7q0 8-11 17-10-9-11-17Z"/>
    <path d="m27 79 7-3 10 25h-8zm46 0-7-3-10 25h8z" fill="#4754bc"/><circle cx="50" cy="94" r="1.6" fill="#859cbc"/>`}
  </svg>`
}

export function pattern(){
  const lines=Array.from({length:45},(_,i)=>`<path d="M ${-60+i*2} 285 C ${160+i*3} ${90+i*3},${280+i*2} ${350-i*6}, 530 ${30-i*4}"/>`).join('')
  const other=Array.from({length:33},(_,i)=>`<path d="M ${120+i*6} -20 Q ${290+i*4} ${46+i*2},515 ${24+i*5}"/>`).join('')
  return `<svg aria-hidden="true" class="guilloche" viewBox="0 0 490 260" preserveAspectRatio="none" fill="none" stroke="white" stroke-width=".85"><g opacity=".24">${lines}</g><g opacity=".09">${other}</g></svg>`
}
