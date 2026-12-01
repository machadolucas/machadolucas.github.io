// Each downloaded file carries its own layout and print styles.
export const briefcasePrintStyles = `
  :root{color-scheme:light;color:#171c24;background:#e9edf1;font:16px/1.6 system-ui,sans-serif}
  *{box-sizing:border-box}
  body{margin:0;padding:clamp(0px,4vw,36px)}
  main{max-width:780px;margin:auto;padding:clamp(18px,5vw,58px);background:#fff}
  h1,h2,h3,h4{line-height:1.2;color:#132843}
  h1{font:700 clamp(2.1rem,7vw,3.8rem)/1.07 Georgia,serif;margin:0}
  h2{font:700 2rem/1.15 Georgia,serif;margin:0 0 .6em}
  h3{margin:1.5em 0 .65em}
  h4{margin:.5em 0}
  p,ul,ol{margin:.55em 0 .95em}
  a{color:#154880;text-decoration-thickness:1px;text-underline-offset:.18em;overflow-wrap:anywhere}
  nav ul{columns:2;column-gap:2em;padding-left:1.35em}
  nav li{break-inside:avoid}
  .masthead{border-top:5px solid #132843;border-bottom:1px solid #aeb9c4;padding:1.05rem 0 .85rem;margin-bottom:.75rem}
  .masthead p{margin:.4em 0 0;color:#37485b}
  address{font-style:normal;margin-bottom:1.4em}
  .resume,.write-up{border-top:1px solid #aeb9c4;padding-top:1.8em;margin-top:2.5em}
  .resume>img{max-width:9rem;float:right;margin:0 0 1rem 1rem}
  .resume-entry{margin:.75em 0 1em}
  .resume-entry p{margin:.25em 0 .5em}
  .write-up header p,.write-up time,.tags{color:#485969}
  .write-up footer{border-top:1px solid #d5dbe2;padding-top:.7em}
  .write-up footer a+a{margin-left:1em}
  img{display:block;max-width:100%;height:auto}
  pre{background:#edf1f4;padding:.8em;white-space:pre-wrap;overflow-wrap:anywhere}
  blockquote{margin-left:0;padding-left:1em;border-left:3px solid #8e9ba8}
  table{width:100%;border-collapse:collapse}
  td,th{padding:.35em;border:1px solid #aeb9c4;text-align:left}
  .picture-reference{display:inline-block;background:#edf1f4;padding:.2em .5em}
  @media(max-width:500px){nav ul{columns:auto}}
  @page{margin:15mm}
  @media print{
    :root{font-size:10.5pt;color:#111;background:#fff}
    body,main{padding:0;max-width:none}
    h1{font-size:27pt}
    h2{font-size:18pt}
    h1,h2,h3,h4{break-after:avoid;color:#111}
    .masthead{padding-top:.6em;border-top-width:2px}
    .screen-only{display:none!important}
    .resume{margin-top:1.1em;padding-top:.7em}
    .resume>img{max-width:6rem}
    .resume-entry,figure,pre,img{break-inside:avoid}
    .write-up{break-before:page;border-top:0;padding:0;margin:0}
    main>nav+.write-up{break-before:auto}
    a{color:inherit}
  }`;
