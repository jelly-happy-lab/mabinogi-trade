/*
  [그림] 알파카와 수레 위의 짐칸, 눈을 그리고 교역소에 맞는 풍경을 깝니다.
  - 풍경 그림은 lands.js 에 있음
  - walker: 수레와 알파카. 움직임은 style.css 의 "움직임" 에 있음
  상자 색은 style.css 의 .t1 ~ .t8 에서 바꿉니다.
*/
window.SCENE = (function () {
  // 어느 교역소에서나 같은 땅 모양
  const ground = "M0 640c200-50 420-26 720-20s520-34 720 0v100H0z";
  const landSvg = l => `<svg class="land" viewBox="0 0 1440 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${l.sky[0]}"/><stop offset=".36" stop-color="${l.sky[1]}"/><stop offset=".7" stop-color="${l.sky[2]}"/></linearGradient></defs>
    <path fill="url(#sky)" d="M0 0h1440v720H0z"/>${l.art}
    <path fill="${l.ground}" d="${ground}"/><path class="cap" fill="#fffaf7" d="${ground}"/>
    <path fill="${l.shade}" opacity=".75" d="M420 676c80-14 170-14 240 0-70 10-170 12-240 0zM820 700c90-12 210-10 290 2-90 10-210 10-290-2zM1180 660c60-10 130-8 180 2-50 8-120 8-180-2z"/>${l.front}</svg>`;

  const walker = `<svg class="walker" viewBox="0 0 850 372" aria-hidden="true"><g id="behind"></g><g id="crates"></g>
  <g id="frame"><ellipse cx="260" cy="352" rx="250" ry="11" fill="#43285f" opacity=".13"/><ellipse cx="708" cy="352" rx="130" ry="11" fill="#43285f" opacity=".13"/>
  <path fill="#43285f" d="M22 284h486c8 0 8 16 0 16H22c-10 0-10-16 0-16z"/><path fill="none" stroke="#43285f" stroke-width="8" stroke-linecap="round" d="M506 292c36 0 56-12 92-18"/>
  <g class="wheel"><circle cx="112" cy="314" r="38" fill="#43285f"/><circle cx="112" cy="314" r="26" fill="#ffd36e"/><path stroke="#43285f" stroke-width="6" d="M112 288v52M86 314h52M94 296l36 36M130 296l-36 36"/></g>
  <g class="wheel"><circle cx="418" cy="314" r="38" fill="#43285f"/><circle cx="418" cy="314" r="26" fill="#ffd36e"/><path stroke="#43285f" stroke-width="6" d="M418 288v52M392 314h52M400 296l36 36M436 296l-36 36"/></g></g>
  <defs><clipPath id="riderclip"><path d="M500-200h400v312H500z"/></clipPath><clipPath id="headclip"><path d="M1121 600C1121 592.7 1121 563.3 1121 556L1121 556C1118.7 554.7 1111.2 551.5 1107 548C1102.8 544.5 1098.2 539.7 1096 535C1093.8 530.3 1094 524.8 1094 520C1094 515.2 1094.5 509.8 1096 506C1097.5 502.2 1100.2 499.3 1103 497C1105.8 494.7 1111.3 492.8 1113 492L1113 492C1113.3 490.8 1114.3 487 1115 485C1115.7 483 1116.7 480.8 1117 480L1117 481C1116 479.5 1111.8 475.3 1111 472C1110.2 468.7 1111 463.8 1112 461C1113 458.2 1115 456.3 1117 455C1119 453.7 1122.8 453.3 1124 453L1124 452C1123.7 450 1121.3 443.7 1122 440C1122.7 436.3 1125.2 432.7 1128 430C1130.8 427.3 1135.5 425 1139 424C1142.5 423 1146 423.7 1149 424C1152 424.3 1155.7 425.7 1157 426L1157 426C1158 424.7 1160.2 420.2 1163 418C1165.8 415.8 1170.2 413.8 1174 413C1177.8 412.2 1182.2 412.7 1186 413C1189.8 413.3 1195.2 414.7 1197 415L1197 415C1201.7 415.8 1216.7 417.2 1225 420C1233.3 422.8 1243.3 430 1247 432L1247 432C1248.8 433 1254.8 435.3 1258 438C1261.2 440.7 1264.2 444.3 1266 448C1267.8 451.7 1268.5 458 1269 460L1269 460C1269.8 461 1273.2 463.7 1274 466C1274.8 468.3 1274.5 471.7 1274 474C1273.5 476.3 1271.5 479 1271 480L1271 480C1272.3 481.3 1277.3 484.7 1279 488C1280.7 491.3 1281.2 496 1281 500C1280.8 504 1279.3 508.7 1278 512C1276.7 515.3 1273.8 518.7 1273 520L1273 520C1274 521.3 1277.8 525 1279 528C1280.2 531 1280.7 534.5 1280 538C1279.3 541.5 1275.8 547.2 1275 549L1275 549C1275 557.5 1275 591.5 1275 600z"/></clipPath></defs>
  <g id="puller"><g><g transform="translate(840 350) scale(-.78 .78) translate(-1094 -830)"><g class="art"><g class="leg off"><path fill="#fbd6cc" d="M1236 745C1233.3 750 1222.8 768 1220 775C1217.2 782 1217.8 782.7 1219 787C1220.2 791.3 1224 797.3 1227 801C1230 804.7 1235.3 807.7 1237 809L1237 809C1240.3 808.7 1250.7 808.5 1257 807C1263.3 805.5 1272 801.2 1275 800L1275 800C1275.7 797.5 1279 794.2 1279 785C1279 775.8 1275.7 751.7 1275 745z"/><path fill="#cb9489" d="M1237 808C1240.3 807.7 1250.7 807.7 1257 806C1263.3 804.3 1272 799.3 1275 798L1275 798C1275.7 800 1278.7 806.5 1279 810C1279.3 813.5 1278.5 816.7 1277 819C1275.5 821.3 1271.2 823.2 1270 824L1270 824C1265.7 824.3 1248.3 825.7 1244 826z"/></g><g class="leg "><path fill="#fbd6cc" d="M1368 745C1368.3 752.5 1369.2 780.3 1370 790C1370.8 799.7 1372.5 800.8 1373 803L1373 803C1375.8 801.8 1384.5 799.7 1390 796C1395.5 792.3 1403.3 783.5 1406 781L1406 781C1406.3 778.8 1408.7 774 1408 768C1407.3 762 1403 748.8 1402 745z"/><path fill="#cb9489" d="M1373 802C1376 800.7 1385.5 797.8 1391 794C1396.5 790.2 1403.5 781.5 1406 779L1406 779C1407.2 781.5 1412.2 789.7 1413 794C1413.8 798.3 1414.5 801.3 1411 805C1407.5 808.7 1396.7 814.3 1392 816C1387.3 817.7 1384.5 815.2 1383 815z"/></g><g class="bob"><g class="pack"><path fill="#b98074" d="M1276 520C1278.2 519.8 1286.8 519.2 1289 519L1289 519C1290.2 517.7 1292.5 512.3 1296 511C1299.5 509.7 1292.7 510.2 1310 511C1327.3 511.8 1385 515.2 1400 516L1400 516C1400 530 1400 586 1400 600L1400 600C1383.3 615 1316.7 675 1300 690L1300 690C1297 689 1285 685 1282 684z"/><path fill="#fadccf" d="M1321 540C1321.8 533.7 1322.8 511.3 1326 502C1329.2 492.7 1335.3 487.5 1340 484C1344.7 480.5 1349 480 1354 481C1359 482 1366 480.2 1370 490C1374 499.8 1376.7 531.7 1378 540z"/><path fill="#cf9181" d="M1385 540C1387.7 530 1398.3 490 1401 480L1401 480C1401.7 479.2 1398.8 474.5 1405 475C1411.2 475.5 1431.5 480.3 1438 483C1444.5 485.7 1443 489.7 1444 491L1444 491C1441.3 499.2 1430.7 531.8 1428 540z"/><ellipse cx="1422" cy="485" rx="19" ry="6" transform="rotate(13 1422 485)" fill="#b57669"/><path fill="#e3a588" d="M1302 524C1302.7 523.5 1283.3 520.2 1306 521C1328.7 521.8 1415.5 527 1438 529C1460.5 531 1440.5 532.3 1441 533L1441 533C1441.5 559.3 1443.5 664.7 1444 691L1444 691C1443.3 691.7 1463.5 695.5 1440 695C1416.5 694.5 1326.3 689.7 1303 688C1279.7 686.3 1300.5 685.5 1300 685z"/><path fill="none" stroke="#cf917a" stroke-width="4" d="M1326 550l102 8-1 113-106-6zM1325 590l102 7M1324 629l103 5"/><path fill="#fde6da" d="M1340 524C1355.8 525 1419.2 529 1435 530L1435 530C1434.3 538.7 1433.7 570.2 1431 582C1428.3 593.8 1421 597.8 1419 601L1419 601C1415.8 598.2 1406.7 588.5 1400 584C1393.3 579.5 1382.5 575.7 1379 574L1379 574C1376.5 569.3 1370.5 554.3 1364 546C1357.5 537.7 1344 527.7 1340 524z"/><path fill="none" stroke="#f8b0b2" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M1375 567C1379.2 568.2 1391 572.8 1400 574C1409 575.2 1424.2 574 1429 574"/><g class="lamp"><circle cx="1449" cy="600" r="46" fill="#ffd98a" opacity=".22"/><circle cx="1449" cy="563" r="12" fill="none" stroke="#8b6163" stroke-width="5"/><path fill="#fbc57a" d="M1432 592h36l-3 49h-34z"/><ellipse cx="1449" cy="622" rx="9" ry="12" fill="#fff3bd"/><path fill="none" stroke="#8b6163" stroke-width="4" d="M1433 594l-2 46M1467 594l-1 46"/><path fill="#8b6163" d="M1441 573h16l16 14q1 6-5 6h-38q-6 0-5-6zM1430 639h38q6 3 5 8t-7 6h-34q-6-1-7-6t5-8z"/></g><path fill="#b98074" d="M1294 686h26v5q-1 7-8 7h-10q-7 0-8-7zM1406 692h26v4q-1 7-8 7h-10q-7 0-8-7z"/></g><path fill="#feede2" d="M1165 600C1163.8 606.7 1161.7 625 1158 640C1154.3 655 1147.2 679.5 1143 690C1138.8 700.5 1134.7 700.8 1133 703L1133 703C1133.7 704.5 1136.5 709.2 1137 712C1137.5 714.8 1135.3 716.7 1136 720C1136.7 723.3 1138.3 728.2 1141 732C1143.7 735.8 1150.2 741.2 1152 743L1152 743C1158.3 748.8 1177 773.2 1190 778C1203 782.8 1223.3 773 1230 772L1230 772C1232.5 772.8 1240 776.3 1245 777C1250 777.7 1255.5 777 1260 776C1264.5 775 1270 771.8 1272 771L1272 771C1274.2 771.8 1280.3 775.3 1285 776C1289.7 776.7 1295.3 776.2 1300 775C1304.7 773.8 1310.8 770 1313 769L1313 769C1320.8 771.7 1345 786.5 1360 785C1375 783.5 1395.8 764.2 1403 760L1403 760C1404.5 756.7 1410 746.3 1412 740C1414 733.7 1415 727.7 1415 722C1415 716.3 1413.8 710.7 1412 706C1410.2 701.3 1405.3 696 1404 694L1404 694C1395 693 1367.8 688.7 1350 688C1332.2 687.3 1305.8 689.7 1297 690L1297 690C1295.7 688.3 1290.3 684.7 1289 680C1287.7 675.3 1289 665 1289 662L1289 662C1288.3 660 1285.5 654.3 1285 650C1284.5 645.7 1285.8 638.3 1286 636L1286 636C1285 633 1281.7 625.7 1280 618C1278.3 610.3 1276.7 594.7 1276 590z"/><path fill="none" stroke="#fbdcd2" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M1300 696C1308.3 696.2 1333 696.2 1350 697C1367 697.8 1393.3 700.3 1402 701"/><path fill="none" stroke="#b98074" stroke-width="17" stroke-linecap="round" stroke-linejoin="round" d="M1200 612C1204.3 616.7 1216.3 632 1226 640C1235.7 648 1247.2 654.7 1258 660C1268.8 665.3 1285.5 670 1291 672"/></g><g class="leg "><path fill="#feede2" d="M1190 722C1185 723 1166.8 723.3 1160 728C1153.2 732.7 1151.7 741.3 1149 750C1146.3 758.7 1144 771.8 1144 780C1144 788.2 1148.2 795.8 1149 799L1149 799C1152.2 800.7 1161.2 807 1168 809C1174.8 811 1186.3 810.7 1190 811L1190 811C1192.2 809.7 1198.8 807 1203 803C1207.2 799 1210.5 792.8 1215 787C1219.5 781.2 1227.8 776.7 1230 768C1232.2 759.3 1234.7 742.7 1228 735C1221.3 727.3 1196.3 724.2 1190 722z"/><path fill="#bd8577" d="M1149 796C1152.2 797.7 1161.3 803.7 1168 806C1174.7 808.3 1185.5 809.3 1189 810L1189 810C1187.5 812.5 1182.3 821.7 1180 825C1177.7 828.3 1178.3 829.3 1175 830C1171.7 830.7 1165.3 830.5 1160 829C1154.7 827.5 1146.2 823.8 1143 821C1139.8 818.2 1140 816.2 1141 812C1142 807.8 1147.7 798.7 1149 796z"/></g><g class="leg off"><path fill="#feede2" d="M1360 718C1354.5 719.7 1334.7 721 1327 728C1319.3 735 1316 750.5 1314 760C1312 769.5 1313.5 778.2 1315 785C1316.5 791.8 1321.7 798.3 1323 801L1323 801C1326.7 801.8 1337.8 805.3 1345 806C1352.2 806.7 1362.5 805.2 1366 805L1366 805C1368 803.5 1374.8 800.2 1378 796C1381.2 791.8 1383.8 782.7 1385 780L1385 780C1387.3 778 1395.8 773.8 1399 768C1402.2 762.2 1404.7 752.2 1404 745C1403.3 737.8 1402.3 729.5 1395 725C1387.7 720.5 1365.8 719.2 1360 718z"/><path fill="#bd8577" d="M1323 798C1326.7 799 1337.8 803 1345 804C1352.2 805 1362.5 804 1366 804L1366 804C1365 806.7 1362.2 816.3 1360 820C1357.8 823.7 1358.8 825.2 1353 826C1347.2 826.8 1330.8 826.2 1325 825C1319.2 823.8 1318.3 823.5 1318 819C1317.7 814.5 1322.2 801.5 1323 798z"/></g><g class="bob"><path fill="none" stroke="#f6cabf" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M1156 731C1155.3 732 1153 735 1152 737C1151 739 1150.3 742 1150 743"/><path fill="none" stroke="#f6cabf" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M1231 765C1230.2 766.3 1228 770 1226 773C1224 776 1220.2 781.3 1219 783"/><path fill="none" stroke="#f6cabf" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M1318 748C1317.3 750.5 1314.5 758.2 1314 763C1313.5 767.8 1314.8 774.7 1315 777"/><g class="nod"><path fill="#fbdccf" d="M1178 425C1179 421.2 1181.7 407.2 1184 402C1186.3 396.8 1189.2 395 1192 394C1194.8 393 1198.3 394.3 1201 396C1203.7 397.7 1207.2 399.2 1208 404C1208.8 408.8 1206.3 421.5 1206 425z"/><path fill="#feede2" d="M1121 600C1121 592.7 1121 563.3 1121 556L1121 556C1118.7 554.7 1111.2 551.5 1107 548C1102.8 544.5 1098.2 539.7 1096 535C1093.8 530.3 1094 524.8 1094 520C1094 515.2 1094.5 509.8 1096 506C1097.5 502.2 1100.2 499.3 1103 497C1105.8 494.7 1111.3 492.8 1113 492L1113 492C1113.3 490.8 1114.3 487 1115 485C1115.7 483 1116.7 480.8 1117 480L1117 481C1116 479.5 1111.8 475.3 1111 472C1110.2 468.7 1111 463.8 1112 461C1113 458.2 1115 456.3 1117 455C1119 453.7 1122.8 453.3 1124 453L1124 452C1123.7 450 1121.3 443.7 1122 440C1122.7 436.3 1125.2 432.7 1128 430C1130.8 427.3 1135.5 425 1139 424C1142.5 423 1146 423.7 1149 424C1152 424.3 1155.7 425.7 1157 426L1157 426C1158 424.7 1160.2 420.2 1163 418C1165.8 415.8 1170.2 413.8 1174 413C1177.8 412.2 1182.2 412.7 1186 413C1189.8 413.3 1195.2 414.7 1197 415L1197 415C1201.7 415.8 1216.7 417.2 1225 420C1233.3 422.8 1243.3 430 1247 432L1247 432C1248.8 433 1254.8 435.3 1258 438C1261.2 440.7 1264.2 444.3 1266 448C1267.8 451.7 1268.5 458 1269 460L1269 460C1269.8 461 1273.2 463.7 1274 466C1274.8 468.3 1274.5 471.7 1274 474C1273.5 476.3 1271.5 479 1271 480L1271 480C1272.3 481.3 1277.3 484.7 1279 488C1280.7 491.3 1281.2 496 1281 500C1280.8 504 1279.3 508.7 1278 512C1276.7 515.3 1273.8 518.7 1273 520L1273 520C1274 521.3 1277.8 525 1279 528C1280.2 531 1280.7 534.5 1280 538C1279.3 541.5 1275.8 547.2 1275 549L1275 549C1275 557.5 1275 591.5 1275 600z"/><path class="rim" fill="none" stroke="#fff6ec" stroke-width="12" stroke-linejoin="round" clip-path="url(#headclip)" d="M1113 492C1113.3 490.8 1114.3 487 1115 485C1115.7 483 1116.7 480.8 1117 480L1117 481C1116 479.5 1111.8 475.3 1111 472C1110.2 468.7 1111 463.8 1112 461C1113 458.2 1115 456.3 1117 455C1119 453.7 1122.8 453.3 1124 453L1124 452C1123.7 450 1121.3 443.7 1122 440C1122.7 436.3 1125.2 432.7 1128 430C1130.8 427.3 1135.5 425 1139 424C1142.5 423 1146 423.7 1149 424C1152 424.3 1155.7 425.7 1157 426L1157 426C1158 424.7 1160.2 420.2 1163 418C1165.8 415.8 1170.2 413.8 1174 413C1177.8 412.2 1182.2 412.7 1186 413C1189.8 413.3 1195.2 414.7 1197 415L1197 415C1201.7 415.8 1216.7 417.2 1225 420C1233.3 422.8 1243.3 430 1247 432L1247 432C1248.8 433 1254.8 435.3 1258 438C1261.2 440.7 1264.2 444.3 1266 448C1267.8 451.7 1268.5 458 1269 460L1269 460C1269.8 461 1273.2 463.7 1274 466C1274.8 468.3 1274.5 471.7 1274 474C1273.5 476.3 1271.5 479 1271 480"/><g class="ear"><path fill="#feede2" d="M1200 446C1201 439.2 1203.5 413.8 1206 405C1208.5 396.2 1211.8 395.5 1215 393C1218.2 390.5 1221.5 389.5 1225 390C1228.5 390.5 1233 392.7 1236 396C1239 399.3 1241.5 404.7 1243 410C1244.5 415.3 1245.3 422 1245 428C1244.7 434 1241.7 443 1241 446z"/><path fill="#fdbfbe" d="M1212 432C1212 429.2 1211 419.7 1212 415C1213 410.3 1215.7 406 1218 404C1220.3 402 1223.7 401.7 1226 403C1228.3 404.3 1231 408.3 1232 412C1233 415.7 1232.8 420.2 1232 425C1231.2 429.8 1227.8 438.3 1227 441L1227 441C1226 440 1223.5 436.5 1221 435C1218.5 433.5 1213.5 432.5 1212 432z"/><path fill="none" stroke="#f6cabf" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" d="M1206 403C1205 404.3 1201.3 408.2 1200 411C1198.7 413.8 1198.3 418.5 1198 420"/><path fill="none" stroke="#fbd9cd" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" d="M1246 433C1245.7 434.2 1244.7 437.8 1244 440C1243.3 442.2 1242.3 445 1242 446"/></g><ellipse class="cheek" cx="1158" cy="523" rx="12" ry="9.5" fill="#fdd3cf"/><ellipse class="eye" cx="1146" cy="503" rx="6.8" ry="9" fill="#85493f"/><g class="nose"><path fill="none" stroke="#a05f55" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M1096.5 511C1097 511.8 1098.1 516 1099.5 516C1100.9 516 1104.1 511.8 1105 511"/><path fill="none" stroke="#a05f55" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" d="M1099 516C1099 517.2 1098.2 521 1099 523C1099.8 525 1102.2 527.8 1104 528C1105.8 528.2 1109 524.7 1110 524"/></g></g><g class="tailend"><path fill="none" stroke="#f993ab" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M1078 678C1077.2 681.2 1073.8 693.8 1073 697"/><path fill="none" stroke="#f993ab" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M1091 684C1090.2 687.3 1086.8 700.7 1086 704"/><path fill="none" stroke="#f993ab" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M1105 689C1104.2 692.3 1100.8 705.7 1100 709"/><path fill="none" stroke="#f993ab" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M1119 693C1118.2 696.3 1114.8 709.7 1114 713"/><path fill="none" stroke="#f993ab" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M1132 696C1131.3 699.2 1128.7 711.8 1128 715"/><path fill="#f98fa8" d="M1118 610C1113.8 616.2 1100.2 635.8 1093 647C1085.8 658.2 1078 672 1075 677L1075 677C1080.2 679.5 1095.5 688 1106 692C1116.5 696 1132.7 699.5 1138 701L1138 701C1140.3 695.3 1147.3 682.2 1152 667C1156.7 651.8 1163.7 619.5 1166 610z"/></g><path fill="#fb97ae" d="M1112 587C1111.5 585.3 1109 580.7 1109 577C1109 573.3 1109.7 567.7 1112 565C1114.3 562.3 1121.2 561.7 1123 561L1123 561C1134.7 560 1173.5 556.8 1193 555C1212.5 553.2 1226 551.2 1240 550C1254 548.8 1269.2 547 1277 548C1284.8 549 1285.3 552.5 1287 556C1288.7 559.5 1287.7 565.3 1287 569C1286.3 572.7 1283.7 576.5 1283 578L1283 578C1284 579.7 1288.3 584 1289 588C1289.7 592 1288.8 598.5 1287 602C1285.2 605.5 1279.5 607.8 1278 609L1278 609C1268.3 610.2 1239.7 613.8 1220 616C1200.3 618.2 1176.7 621.3 1160 622C1143.3 622.7 1128.5 621.5 1120 620C1111.5 618.5 1111 616.7 1109 613C1107 609.3 1107.5 602.3 1108 598C1108.5 593.7 1111.3 588.8 1112 587z"/><path fill="none" stroke="#f27f9b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M1124 588C1135 587.5 1167 586.8 1190 585C1213 583.2 1250 578.3 1262 577"/></g></g></g></g></g>
</svg>`;

  document.getElementById("scene").innerHTML = `<div id="land"></div><div id="snow"></div>` + walker;

  /*
    수레를 끄는 동물과 탈것. 코끼리, 말, 낙타, 개썰매는 동물이 끌고 알파카는 등의 바구니에 탐
    부유선과 비행범선은 바퀴 대신 배가 떠 있고 알파카는 뱃머리에 섬. 나머지는 알파카가 직접 끎
    알파카 그림은 그대로 작게 줄여 씀
  */
  const part = id => document.getElementById(id), alpaca = part("puller").innerHTML, wheels = part("frame").innerHTML;
  const rider = `<g clip-path="url(#riderclip)"><g transform="translate(392 14) scale(.4)">${alpaca}</g></g>`;
  const seat = `<path fill="#dcab74" d="M632 108h108l-8 46a8 8 0 0 1-8 7h-76a8 8 0 0 1-8-7z"/><path d="M654 124v28M676 124v30M698 124v30M719 124v28" stroke="#b98552" stroke-width="5" stroke-linecap="round"/><rect x="625" y="101" width="122" height="16" rx="8" fill="#c4915d"/>`;
  const riding = (x, y) => `<g transform="translate(${x} ${y})">${rider}${seat}</g>`;
  // 가는 다리. top 부터 땅(350)까지
  const limb = (x, top, w, c, hoof, off) => `<g class="leg${off ? " off" : ""}"><path fill="${c}" d="M${x} ${top}h${w}l-3 ${340 - top}h-${w - 6}z"/><path fill="${hoof}" d="M${x + 1} 350c0-9 3-15 6-15h${w - 14}c5 0 9 7 10 15z"/></g>`;
  const foot = (x, c, off) => `<g class="leg${off ? " off" : ""}"><path fill="${c}" d="M${x} 262h44v74c0 9-5 14-13 14h-18c-8 0-13-5-13-14z"/><path fill="#fff3ea" d="M${x + 6} 350c0-7 4-10 8-10s8 3 8 10zM${x + 24} 350c0-7 4-10 8-10s8 3 8 10z"/></g>`;
  const elephant = `${foot(640, "#a79fc4", true)}${foot(738, "#a79fc4")}
    <g class="bob"><g class="tailend"><path d="M606 214c-16 8-20 28-15 46" fill="none" stroke="#a79fc4" stroke-width="8" stroke-linecap="round"/><path fill="#7d749f" d="M583 256c5-4 13-4 16 0 2 10-2 18-10 23-6-6-9-14-6-23z"/></g>
      ${rider}
      <path fill="#c5bedd" d="M598 236c0-52 38-82 94-82 60 0 100 30 100 84 0 48-38 72-98 72s-96-24-96-74z"/><path fill="#b4acd0" d="M606 268c30 20 128 26 178 0-14 28-46 42-90 42-46 0-76-14-88-42z"/>
      <path fill="#f98fa8" d="M640 150h92l12 74c-34 12-82 12-116 0z"/><path fill="#ffd36e" d="M628 224c34 12 82 12 116 0l2 12c-36 13-84 13-120 0z"/>
      ${seat}</g>
    ${foot(612, "#c5bedd")}${foot(708, "#c5bedd", true)}
    <g class="bob"><g class="nod"><path d="M826 214c20 22 22 52 18 74-3 16 6 24 18 22 8-2 12-8 12-15" fill="none" stroke="#c5bedd" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/><path d="M838 252l17-4M842 272l16-1" stroke="#a79fc4" stroke-width="4" stroke-linecap="round"/>
      <path fill="#fffaf0" d="M808 240c4 14 14 22 27 22 3 0 3-4 1-6-7-5-10-11-10-19z"/><path fill="#c5bedd" d="M722 194c0-38 26-62 60-62 36 0 60 26 60 60 0 36-26 62-60 62s-60-24-60-60z"/>
      <ellipse class="eye" cx="808" cy="190" rx="6.500" ry="8.500" fill="#43285f"/><ellipse cx="796" cy="216" rx="12" ry="8" fill="#f7b7bf" opacity=".85"/>
      <g class="ear"><path fill="#a79fc4" d="M772 158c-22-26-70-20-78 18-7 34 14 66 44 66 26 0 42-24 42-50 0-14-2-26-8-34z"/><path fill="#f3c3d0" d="M762 170c-16-16-46-12-52 12-5 23 9 44 29 44 18 0 30-16 30-34 0-9-2-16-7-22z"/></g>
      <path fill="#ffd36e" d="M790 134c14 2 28 11 36 22l-12 7c-6-8-15-13-25-15z"/></g></g>`;
  const horse = `${limb(640, 240, 27, "#b98567", "#5e3b36", true)}${limb(748, 240, 27, "#b98567", "#5e3b36")}
    <g class="bob"><g class="tailend"><path fill="#7a4b40" d="M612 190c-26 4-36 32-32 66 1 14-4 22-10 28 20 2 36-12 38-36 1-20 4-32 14-40z"/></g>
      <path fill="#d9a583" d="M602 214c0-34 26-50 62-50h66c44 0 70 18 70 56 0 36-28 54-70 54h-64c-40 0-64-20-64-60z"/><path fill="#c79070" d="M606 236c40 22 140 24 190 2-8 24-32 36-66 36h-64c-32 0-54-14-60-38z"/></g>
    ${limb(612, 240, 29, "#d9a583", "#6d463f")}${limb(720, 240, 29, "#d9a583", "#6d463f", true)}
    <g class="bob">${riding(-6, 14)}<path fill="#8f9be0" d="M640 172h80l8 48c-28 9-68 9-96 0z"/><path fill="#ffd36e" d="M633 214c28 8 66 8 94 0l1 10c-28 9-68 9-96 0z"/>
      <g class="nod"><path fill="#d9a583" d="M738 212c10-34 20-66 34-92h46c2 40-4 76-26 104z"/><path fill="#7a4b40" d="M772 100c-22 14-40 52-44 92 8 6 16 4 20-2 2 4 8 4 12-2 4-28 14-56 32-76z"/>
        <path fill="#d9a583" d="M768 122c2-24 20-38 42-36 18 2 28 16 38 36 8 14 14 26 10 36-5 12-22 14-36 8-12-5-18-10-28-12-16-4-27-14-26-32z"/><path fill="#f3d9c6" d="M838 128c10 4 22 20 20 30-5 12-22 14-34 8-4-14 2-30 14-38z"/>
        <g class="ear"><path fill="#d9a583" d="M782 98c-6-16-4-30 4-38 10 8 16 20 16 34z"/><path fill="#f3c3b4" d="M787 92c-3-8-2-16 1-22 5 6 7 12 7 20z"/></g><path fill="#7a4b40" d="M792 90c10-8 24-6 30 4-4 10-14 14-22 24-4-10-8-18-8-28z"/>
        <ellipse class="eye" cx="822" cy="122" rx="5.500" ry="7.500" fill="#43285f"/><ellipse cx="814" cy="142" rx="9" ry="6" fill="#ef9f98" opacity=".8"/><circle cx="848" cy="146" r="3" fill="#8a5a4c"/></g></g>`;
  const camel = `${limb(644, 230, 23, "#cf9a5d", "#8a5f3c", true)}${limb(744, 230, 23, "#cf9a5d", "#8a5f3c")}
    <g class="bob"><g class="tailend"><path d="M612 206c-14 10-18 28-14 46" fill="none" stroke="#cf9a5d" stroke-width="7" stroke-linecap="round"/><path fill="#8a5f3c" d="M591 248c5-3 11-3 14 0 1 9-2 15-8 19-5-5-8-11-6-19z"/></g>
      <path fill="#ecc083" d="M602 214c0-26 18-38 36-52 16-14 28-24 46-24s32 12 46 26c22 8 66 4 66 50 0 36-26 52-68 52h-62c-40 0-64-16-64-52z"/><path fill="#dba968" d="M606 230c44 20 140 22 188 0-8 24-32 36-66 36h-62c-32 0-54-12-60-36z"/></g>
    ${limb(616, 230, 25, "#ecc083", "#a5764a")}${limb(716, 230, 25, "#ecc083", "#a5764a", true)}
    <g class="bob">${riding(-4, 4)}<path fill="#5fb3ac" d="M636 164h92l10 44c-32 11-80 11-112 0z"/><path fill="#ffd36e" d="M627 202c32 10 78 10 110 0l2 11c-34 11-80 11-114 0z"/>
      <g class="nod"><path d="M774 222c40-4 34-52 38-96" fill="none" stroke="#ecc083" stroke-width="36" stroke-linecap="round"/>
        <path fill="#ecc083" d="M786 112c0-22 16-34 36-32 20 1 28 12 38 24 8 10 10 24 0 32-10 7-24 4-36 4-22 0-38-8-38-28z"/><path fill="#f8dfb9" d="M844 106c12 4 24 18 16 30-8 7-20 5-30 4 0-14 4-26 14-34z"/>
        <g class="ear"><path fill="#cf9a5d" d="M792 90c-10-6-14-16-10-24 12 0 20 8 22 20z"/></g><path fill="#dba968" d="M800 84c4-12 18-16 28-8-4 10-16 14-28 8z"/>
        <path d="M818 102c5-4 11-4 15 0" fill="none" stroke="#8a5f3c" stroke-width="3.500" stroke-linecap="round"/><ellipse class="eye" cx="826" cy="109" rx="5" ry="6.500" fill="#43285f"/><ellipse cx="816" cy="125" rx="9" ry="6" fill="#f2a58f" opacity=".8"/><path d="M850 130c-5 3-10 3-14 1" fill="none" stroke="#a5764a" stroke-width="3" stroke-linecap="round"/><circle cx="858" cy="116" r="2.500" fill="#a5764a"/>
        <path d="M789 118c-8-10-4-24 4-32" fill="none" stroke="#e2607f" stroke-width="5" stroke-linecap="round"/></g></g>`;
  const dog = (x, c, dark, off) => `<g transform="translate(${x} 0)">${limb(30, 290, 20, dark, "#fff8f2", !off)}${limb(84, 290, 20, dark, "#fff8f2", off)}
    <g class="bob"><g class="tailend"><path d="M22 268c-20-4-26-24-14-36 8-8 20-4 20 6" fill="none" stroke="${c}" stroke-width="15" stroke-linecap="round"/><path d="M10 230c8-6 18-2 18 7" fill="none" stroke="#fff8f2" stroke-width="13" stroke-linecap="round"/></g>
      <path fill="${c}" d="M14 276c0-26 18-36 44-36h26c28 0 42 14 42 38 0 26-16 38-44 38H54c-26 0-40-14-40-40z"/><path fill="#fff8f2" d="M24 300c30 8 66 4 78-30l22 4c2 28-14 42-42 42H54c-14 0-24-6-30-16z"/></g>
    ${limb(18, 290, 21, c, "#fff8f2", off)}${limb(96, 290, 21, "#fff8f2", "#fff8f2", !off)}
    <g class="bob"><path d="M92 250c12 14 26 22 40 24" stroke="#e2607f" stroke-width="10" stroke-linecap="round"/><g class="nod"><g class="ear"><path fill="${dark}" d="M88 204c-4-18 0-32 6-38 12 6 20 16 22 28z"/><path fill="#f3c3d0" d="M94 196c-2-9 0-16 2-20 6 4 10 10 11 16z"/></g><path fill="${c}" d="M112 192c4-14 12-22 18-24 6 8 8 20 6 32z"/>
      <path fill="${c}" d="M82 224c0-24 18-38 40-38s38 14 38 36c0 24-18 38-40 38s-38-14-38-36z"/><path fill="#fff8f2" d="M100 236c0-14 8-18 14-28 4 4 8 4 12 0 6 8 12 8 22 12 12 4 18 10 16 18-4 12-20 20-38 20-16 0-26-10-26-22z"/>
      <ellipse class="eye" cx="126" cy="219" rx="4.500" ry="6" fill="#43285f"/><ellipse cx="115" cy="234" rx="8" ry="5" fill="#f7b7bf"/><ellipse cx="159" cy="226" rx="6" ry="5" fill="#43285f"/><path d="M156 233c-2 7-9 9-15 6" fill="none" stroke="#43285f" stroke-width="3" stroke-linecap="round"/></g></g></g>`;
  const dogs = `<g class="bob">${`<g transform="translate(74 109) scale(.8)">${rider}${seat}</g>`}</g>${dog(580, "#8c93ad", "#6e748f")}${dog(700, "#c79a78", "#a87b5c", true)}<path d="M560 276c60 10 160 8 250-4" fill="none" stroke="#e2607f" stroke-width="5" stroke-linecap="round" opacity=".9"/>`;
  const shade = `<ellipse cx="260" cy="352" rx="250" ry="11" fill="#43285f" opacity=".13"/><ellipse cx="708" cy="352" rx="130" ry="11" fill="#43285f" opacity=".13"/>`;
  const runners = `${shade}<path fill="#43285f" d="M22 284h486c8 0 8 16 0 16H22c-10 0-10-16 0-16z"/><path fill="none" stroke="#43285f" stroke-width="9" stroke-linecap="round" d="M112 298v40M250 298v40M400 298v40"/><path fill="none" stroke="#b56a4b" stroke-width="13" stroke-linecap="round" d="M34 342h440c34 0 52-14 48-40-2-12-16-14-22-4"/><path fill="none" stroke="#e2607f" stroke-width="5" stroke-linecap="round" d="M506 292c30-2 48-8 74-18"/>`;
  const hull = `<ellipse cx="430" cy="362" rx="330" ry="9" fill="#43285f" opacity=".13"/><path fill="#b56a4b" d="M8 284h820c14 0 20 8 12 18-24 28-62 42-110 42H112c-52 0-88-22-104-60z"/><path fill="#96543f" d="M36 324c20 14 44 20 76 20h618c40 0 72-10 96-30-20 6-44 10-80 10z"/><path fill="#ffd36e" d="M4 276h830c14 0 14 18 0 18H8c-12 0-14-18-4-18z"/><g fill="#8fd6ea"><circle cx="180" cy="318" r="11"/><circle cx="330" cy="318" r="11"/><circle cx="480" cy="318" r="11"/><circle cx="630" cy="318" r="11"/></g><path class="puff" fill="#fffdf8" opacity=".85" d="M90 366c-4-16 18-24 30-14 8-16 36-14 40 2 16-6 30 2 28 14zM560 368c-2-14 16-20 28-12 8-14 34-12 38 2 14-4 26 2 24 12z"/>`;
  const sails = `<rect x="560" y="10" width="12" height="272" rx="5" fill="#8a4f3f"/><path fill="#fff6e6" d="M558 28c-90 14-150 70-176 150 58-10 122-4 176 24z"/><path fill="#f3dcc4" d="M558 150c-54-14-108-14-160-4-6 10-12 20-16 32 58-10 122-4 176 24z"/><path fill="#f98fa8" d="M572 10c22-8 34 8 58 0v28c-24 8-36-8-58 0z"/>`;
  const deck = `<g transform="translate(142 8) scale(.8)">${alpaca}</g>`;
  const RIDES = {
    alpaca: [alpaca, wheels, ""], elephant: [elephant, wheels, ""], wagon: [horse, wheels, ""], camel: [camel, wheels, ""], sled: [dogs, runners, ""],
    boat: [deck, hull, ""], ship: [deck, hull, sails]
  };
  let pulling = "alpaca";
  function pull(id) {
    const now = RIDES[id] ? id : "alpaca";
    if (now === pulling) return;
    pulling = now;
    ["puller", "frame", "behind"].forEach((k, i) => { part(k).innerHTML = RIDES[now][i]; });
    document.querySelector(".walker").classList.toggle("afloat", now === "boat" || now === "ship");
  }

  // 교역소 풍경. 같은 곳이면 다시 그리지 않음
  let shown = null;
  function place(post) {
    if (post === shown) return;
    shown = post;
    document.getElementById("land").innerHTML = landSvg(LANDS[post]);
    document.body.style.setProperty("--ground", LANDS[post].ground);
  }

  /*
    날씨: "" 계절 따라, clear 맑음 (연두 잎사귀, 나비, 작은 새), snow 눈, petal 꽃비
    계절 따라: 12~2월은 눈, 3~5월은 꽃비, 나머지는 맑음
  */
  const WEATHER = [["", "계절 따라"], ["clear", "맑음"], ["snow", "눈"], ["petal", "꽃비"]];
  const season = month => [11, 0, 1].includes(month) ? "snow" : [2, 3, 4].includes(month) ? "petal" : "clear";

  // 맑은 날의 나비와 작은 새. 글씨가 있는 곳은 피함. at = [왼쪽, 위], 휴대폰에서는 phone 자리
  const wings = c => [1, -1].map(d => `<g transform="scale(${d} 1)"><g class="wing"><path fill="${c}" d="M1 0C3-12 15-14 15-6 15 0 7 2 1 1z"/><path fill="${c}" opacity=".8" d="M1 1c7 0 11 3 9 8-3 4-8 0-9-6z"/></g></g>`).join("");
  const butterfly = c => `<svg viewBox="-16 -13 32 26" width="24">${wings(c)}<path stroke="#8a6a5c" stroke-width="1.800" stroke-linecap="round" d="M0-5V6"/></svg>`;
  const bird = `<svg viewBox="0 0 52 40" width="42"><path fill="#a58a94" d="M2 15c6-2 13 1 17 6l-4 5C9 24 4 20 2 15z"/><path fill="#fffdf8" d="M14 24C14 12 23 6 32 6c9 0 14 6 14 13 0 10-8 16-17 16-9 0-15-4-15-11z"/><path fill="#f7b7bf" opacity=".8" d="M33 21a3 2.400 0 1 0 6 0 3 2.400 0 1 0-6 0z"/><circle cx="38" cy="15" r="1.900" fill="#43285f"/><path fill="#f0a65a" d="M45 15l6 2.500-6 2.500z"/><path class="flap" fill="#c3a9b0" d="M20 20c5-3 12-2 14 2-2 6-9 8-14 4z"/></svg>`;
  const FLY = [
    { art: butterfly("#fffdf4"), at: [66, 13], phone: [44, 65], time: 19 }, { art: butterfly("#fff2a8"), at: [30, 60], phone: [8, 68], time: 24 },
    { art: butterfly("#fff2a8"), at: [84, 29], phone: [88, 66], time: 21 }, { art: butterfly("#fffdf4"), at: [6, 68], phone: [58, 92], time: 27 },
    { art: bird, at: [60, 25], phone: [60, 64], time: 23 }, { art: bird, at: [40, 7], phone: [], time: 29 }
  ];
  const flyers = () => FLY.map((f, i) => `<b class="${f.phone.length ? "" : "wide"}" style="--x:${f.at[0]}%;--y:${f.at[1]}%;--px:${f.phone[0]}%;--py:${f.phone[1]}%;animation-duration:${f.time}s;animation-delay:-${i * 6}s">${f.art}</b>`).join("");

  // 눈송이, 꽃잎, 잎사귀는 매번 같은 자리에서 시작하도록 순서대로 정함
  function weather(choice) {
    const now = choice || season(new Date().getMonth()), leaf = now !== "snow", box = document.getElementById("snow"), green = ["#a5d482", "#c3e39a", "#86c98b"];
    document.body.classList.toggle("winter", now === "snow");
    box.className = now;
    box.innerHTML = Array.from({ length: { snow: 60, petal: 34, clear: 16 }[now] }, (_, i) => {
      const size = now === "clear" ? 12 + i % 3 * 3 : leaf ? 9 + i % 3 * 3 : 3 + i % 4 * 2, time = (now === "clear" ? 14 : 9) + i % 8;
      return `<i style="left:${(i * 37 + 5) % 104 - 4}%;--rest:${(i * 53) % 95}%;--turn:${(i * 67) % 360}deg;width:${size}px;height:${leaf ? size * (now === "clear" ? .55 : .72) : size}px;${now === "clear" ? `background:${green[i % 3]};` : ""}animation-duration:${time}s;animation-delay:-${(i * 2.3) % time}s"></i>`;
    }).join("") + (now === "clear" ? flyers() : "");
  }

  // boxes = [{ tier, count }] 한 칸에 하나씩. slots = 최대 칸 수
  function cargo(boxes, slots) {
    const total = Math.min(60, Math.max(slots, boxes.length));
    const rows = total <= 6 ? 1 : total <= 12 ? 2 : total <= 24 ? 3 : 5;
    const cols = Math.max(6, Math.ceil(total / rows)), step = 468 / cols, scale = (step - 5) / 73;
    // 아랫줄부터 채워서 위에 빈칸이 남게 함
    document.getElementById("crates").innerHTML = Array.from({ length: total }, (_, i) => {
      const b = boxes[i], x = 34 + (i % cols) * step, y = 283 - (Math.floor(i / cols) + 1) * step + 5;
      const top = i + cols >= Math.min(boxes.length, total);
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(3)})">` + (b
        ? `<g class="crate t${b.tier}${i >= slots ? " over" : ""}"><rect width="73" height="73" rx="9"/><path class="shade" d="M0 52h73v12a9 9 0 0 1-9 9H9a9 9 0 0 1-9-9z"/><path class="ribbon" d="M29 0h15v15l-7.500-5-7.500 5z"/><text x="36.500" y="45">${b.tier}</text><text class="count" x="36.500" y="68">${b.count}개</text>${top ? `<path class="cap" fill="#fffafc" d="M3 6C3-5 12-8 20-6c8-7 22-6 28-1 10-4 23 0 22 11-6 7-12 0-18 4s-12-4-20 0-22 4-29-2z"/>` : ""}</g>`
        : `<rect class="empty" x="2" y="2" width="69" height="69" rx="9"/>`) + "</g>";
    }).join("");
  }

  /*
    물물교역이 아닌 페이지의 짐. 수레 바닥은 y 284, 폭은 28~505. 화면에서는 아주 작으니 크고 단순하게 그림
    limited 한정품: 보물 상자, 리본 상자, 돈주머니 / auction 경매장: 망치, 칼, 염색약, 가격표 상자
  */
  const p = (d, f, more = "") => `<path d="${d}" fill="${f}" ${more}/>`, line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const coin = (x, y, r = 17) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f0ae3c"/><circle cx="${x}" cy="${y - 2}" r="${r - 4}" fill="#ffd773"/>`;
  const shine = (x, y, r, wait) => p(`M${x} ${y - r}q${r * .15} ${r * .85} ${r} ${r}q${-r * .85} ${r * .15} ${-r} ${r}q${-r * .15} ${-r * .85} ${-r} ${-r}q${r * .85} ${-r * .15} ${r} ${-r}z`, "#fff", `class="twinkle" style="animation-delay:-${wait}s"`);
  const gift = (x, y, w, h, c, dark, ribbon) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="9" fill="${c}"/>${p(`M0 ${h - 18}h${w}v9a9 9 0 0 1-9 9H9a9 9 0 0 1-9-9z`, dark)}<rect x="${w / 2 - 9}" width="18" height="${h}" fill="${ribbon}"/><rect x="-5" y="-5" width="${w + 10}" height="24" rx="7" fill="${dark}"/><rect x="${w / 2 - 9}" y="-5" width="18" height="24" fill="${ribbon}"/>${p(`M${w / 2} -6c-10-26-40-24-36-8 2 9 20 10 36 8zM${w / 2} -6c10-26 40-24 36-8-2 9-20 10-36 8z`, ribbon)}</g>`;
  const pouch = (x, y, c, dark) => `<g transform="translate(${x} ${y})">${p("M30 30C6 48-4 74 4 92c4 9 12 12 24 12h34c12 0 20-3 24-12 8-18-2-44-26-62z", c)}${p("M4 88c0 0 40 10 82 0-3 11-11 16-24 16H28C15 104 7 99 4 88z", dark)}${p("M24 6c8 5 12 5 21 0 9 5 13 5 21 0l-7 24H31z", c)}${line("M29 30h32", "#ffd773", 8)}${coin(45, 68, 15)}</g>`;
  const dye = (x, y, c) => `<g transform="translate(${x} ${y})">${p("M17 22v14C4 42 0 52 0 62v14c0 8 5 12 12 12h32c7 0 12-4 12-12V62c0-10-4-20-17-26V22z", "#fff8f4")}${p("M5 58h46v17c0 5-3 8-8 8H13c-5 0-8-3-8-8z", c)}<rect x="13" y="8" width="30" height="16" rx="5" fill="#96707f"/>${line("M12 52c2-5 5-7 9-9", "#fff", 5)}</g>`;
  const LOADS = {
    limited: gift(38, 190, 104, 94, "#ee8fa6", "#dc6f8c", "#fff3df") + gift(52, 122, 72, 60, "#8f9be0", "#747fcc", "#ffe0a0")
      + p("M168 176c0-46 24-66 60-66h76c36 0 60 20 60 66z", "#8a4f3f") + p("M184 176c0-34 18-50 46-50h72c28 0 46 16 46 50z", "#5e3340")
      + [[206, 184], [240, 176], [276, 180], [312, 175], [334, 186], [224, 160], [258, 154], [296, 157], [276, 138]].map(c => coin(...c, 20)).join("")
      + `<rect x="164" y="186" width="204" height="98" rx="10" fill="#b56a4b"/>` + p("M164 258h204v16a10 10 0 0 1-10 10H174a10 10 0 0 1-10-10z", "#96543f") + `<rect x="164" y="186" width="204" height="17" rx="7" fill="#ffd36e"/><rect x="186" y="186" width="17" height="98" fill="#ffd36e"/><rect x="329" y="186" width="17" height="98" fill="#ffd36e"/><rect x="246" y="190" width="40" height="46" rx="9" fill="#ffd36e"/><circle cx="266" cy="211" r="7" fill="#43285f"/><rect x="263" y="211" width="6" height="15" rx="3" fill="#43285f"/>`
      + pouch(386, 180, "#c79bd4", "#ac7dbd") + coin(384, 270, 14) + shine(232, 132, 17, 0) + shine(326, 146, 13, 1.1) + shine(120, 116, 11, 2),
    auction: p("M152 134h32v70h-32z", "#dfe6f4") + p("M168 134h16v70h-16z", "#b9c4df") + `<rect x="159" y="78" width="18" height="46" fill="#8a4f3f"/><circle cx="168" cy="72" r="14" fill="#ffd36e"/><rect x="124" y="118" width="88" height="20" rx="10" fill="#ffd36e"/>`
      + `<rect x="40" y="198" width="200" height="86" rx="9" fill="#d49a6a"/>` + p("M40 254h200v21a9 9 0 0 1-9 9H49a9 9 0 0 1-9-9z", "#ba7f55") + line("M46 226h188", "#ba7f55", 5)
      + line("M206 200c10 8 10 16 6 26", "#43285f", 4) + `<g transform="rotate(10 210 246)">${p("M210 220l22 17v32a6 6 0 0 1-6 6h-32a6 6 0 0 1-6-6v-32z", "#fff6e6")}<circle cx="210" cy="236" r="5" fill="#43285f"/>${coin(210, 257, 11)}</g>`
      + dye(56, 110, "#ee7f92") + dye(262, 196, "#62b8b4") + dye(254, 108, "#8f9be0").replace("translate(254 108)", "translate(290 134) scale(.7)")
      + `<rect x="338" y="256" width="152" height="28" rx="9" fill="#8a4f3f"/><rect x="354" y="240" width="120" height="20" rx="8" fill="#b56a4b"/>`
      + `<g class="gavel">${line("M418 178l74 40", "#b56a4b", 15)}<g transform="rotate(28 400 170)"><rect x="370" y="124" width="60" height="92" rx="9" fill="#8a4f3f"/><rect x="364" y="122" width="72" height="17" rx="7" fill="#ffd36e"/><rect x="364" y="201" width="72" height="17" rx="7" fill="#ffd36e"/></g></g>` + shine(208, 92, 15, .6)
  };
  // 채집: 바구니에 즐겨찾기한 채집물. 새로 넣은 것만 위에서 떨어짐
  let held = null;
  function basket(names) {
    const now = names.join();
    if (held && held.join() === now) return;
    const size = names.length > 11 ? 92 : 112, wide = names.length > 11 ? 6 : 5, step = (430 - size) / (wide - 1), rows = [];
    for (let i = 0, r = 0; i < names.length; r++) { const n = wide - r % 2; rows.push(names.slice(i, i + n)); i += n; }
    const item = (name, x, y) => ICONS.of(name).replace("<svg ", `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${size}" height="${size}" `);
    // 뒤쪽 윗줄부터 그려 아랫줄이 앞에 오게 함
    const pile = rows.map((l, r) => l.map((n, i) => `<g class="${held && !held.includes(n) ? "haulin" : ""}">${item(n, 51 + (r % 2 ? step / 2 : 0) + i * step + (r || l.length === wide ? 0 : (wide - l.length) * step / 2), 236 - size - r * size * .56 - 6)}</g>`).join("")).reverse().join("");
    const weave = Array.from({ length: 11 }, (_, i) => line(`M${66 + i * 40} 238v32`, "#b98552", 6)).join("");
    document.getElementById("crates").innerHTML = pile + p("M36 216h460l-14 60a10 10 0 0 1-10 8H60a10 10 0 0 1-10-8z", "#dcab74") + weave + line("M52 254h428", "#c4915d", 6) + `<rect x="28" y="208" width="476" height="22" rx="11" fill="#c4915d"/>`;
    held = names.slice();
  }
  const haul = kind => { document.getElementById("crates").innerHTML = LOADS[kind]; };

  return { cargo, pull, haul, basket, weather, place, WEATHER, season };
})();
