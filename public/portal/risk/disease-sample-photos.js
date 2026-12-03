/**
 * 罹患症状の参考画像（症状イラスト＋Wikimedia Commons・USDA 等の写真）。
 * primaryLocalSrc がある場合はイラストを先に、従来の Commons 写真と説明を続けて表示します。
 */
const OrchardDiseaseSamplePhotos = (() => {
  const ILLUST_CREDIT = "症状参考図（教育用イラスト・果樹園しごと）";
  const ILLUST_LICENSE = "本リポジトリ内";

  /** @type {Record<string, { src: string, localSrc?: string, primaryLocalSrc?: string, primaryAlt?: string, primaryCaption?: string, alt: string, caption: string, credit: string, license: string, commonsPage: string }>} */
  const PHOTOS = {
    "apple:scab": {
      primaryLocalSrc: "/portal/risk/images/diseases/apple-scab-symptoms.jpg",
      primaryAlt: "リンゴ黒星病の症状（教育用イラスト）",
      primaryCaption:
        "黒星病（Venturia inaequalis）の葉・果実・新梢の主要症状。かさぶた状・すす状病斑、裂果、新梢の亀裂など。",
      src: "https://upload.wikimedia.org/wikipedia/commons/5/50/Apple_scab.jpg",
      alt: "りんご黒星病の罹病果実",
      caption: "果実に黒褐色のかさぶた状の斑点ができます。",
      credit: "Peggy Greb（USDA ARS）",
      license: "パブリックドメイン（USDA）",
      commonsPage: "https://commons.wikimedia.org/wiki/File:Apple_scab.jpg",
    },
    "apple:marssonina": {
      primaryLocalSrc: "/portal/risk/images/diseases/apple-marssonina-symptoms.jpg",
      primaryAlt: "リンゴ褐斑病の症状（教育用イラスト）",
      primaryCaption:
        "褐斑病（Marssonina coronaria）の葉の褐斑・グリーンアイ、果実の小円形陥没斑、早期落葉による枝の裸出。",
      src: "https://upload.wikimedia.org/wikipedia/commons/e/e7/Marssonina_blotch_on_a_%27Rome%27_apple_leaf.jpg",
      alt: "りんご褐斑病の罹病葉",
      caption:
        "葉に褐色斑・穴開き状の斑が出ます（葉の典型例。果実にも褐色斑が出ることがあります）。",
      credit: "Jimhue",
      license: "CC0（パブリックドメイン相当）",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Marssonina_blotch_on_a_%27Rome%27_apple_leaf.jpg",
    },
    "apple:alternaria": {
      primaryLocalSrc: "/portal/risk/images/diseases/apple-alternaria-symptoms.jpg",
      primaryAlt: "リンゴ斑点落葉病の症状（教育用イラスト）",
      primaryCaption:
        "斑点落葉病（Alternaria alternata apple pathotype）の同心輪紋状斑・せん孔、果実の陥没斑、新梢の早期落葉。",
      src: "https://upload.wikimedia.org/wikipedia/commons/3/36/Diseased_apple.jpg",
      alt: "斑点のある罹病りんご果実",
      caption: "果実表面の褐色〜黒色の斑点・変色の例です。",
      credit: "Bill Kasman",
      license: "CC0",
      commonsPage: "https://commons.wikimedia.org/wiki/File:Diseased_apple.jpg",
    },
    "apple:anthracnose": {
      primaryLocalSrc: "/portal/risk/images/diseases/apple-anthracnose-symptoms.jpg",
      primaryAlt: "リンゴ炭疽病の症状（教育用イラスト）",
      primaryCaption:
        "炭疽病（Colletotrichum gloeosporioides）の果実陥没斑と鮭肉色の分生子塊、葉の褐色斑・黄化、枝幹の胴枯れ。",
      src: "https://upload.wikimedia.org/wikipedia/commons/7/7f/Bitter_rot_on_a_Honeycrisp_apple.jpg",
      alt: "りんご果実の腐敗型病斑",
      caption:
        "果実のくぼんだ褐色・黒色の腐敗斑（炭疽・ビターロット類の症状例）。",
      credit: "Jesusistmeinhimmelunderde",
      license: "CC BY-SA 4.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Bitter_rot_on_a_Honeycrisp_apple.jpg",
    },
    "apple:valsa_canker": {
      primaryLocalSrc: "/portal/risk/images/diseases/apple-valsa-symptoms.jpg",
      primaryAlt: "リンゴ腐らん病の症状（教育用イラスト）",
      primaryCaption:
        "腐らん病（Valsa ceratosperma）の幹・枝の赤褐色軟化腐敗、胞子角の噴出、枝枯れと葉の萎凋。",
      src: "https://upload.wikimedia.org/wikipedia/commons/2/28/Ruhland%2C_Grenzstr._3%2C_Apfelbaum%2C_Baumkrebs_am_Stamm%2C_Nachwinter%2C_01.jpg",
      alt: "栽培りんご（Malus domestica）主幹のかんじょく",
      caption:
        "主幹の樹皮陥没・腐敗（腐らん病の枝幹症状の参考）。写真はドイツの栽培りんごの幹かんじょくで、Commons 上は Botryosphaeria stevensii と記載されています（*Valsa ceratosperma* ではありませんが、幹部かんじょくの見え方の参考です）。",
      credit: "Wilhelm Zimmerling PAR",
      license: "CC BY-SA 4.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Ruhland,_Grenzstr._3,_Apfelbaum,_Baumkrebs_am_Stamm,_Nachwinter,_01.jpg",
    },
    "apple:blotch": {
      primaryLocalSrc: "/portal/risk/images/diseases/apple-blotch-symptoms.jpg",
      primaryAlt: "リンゴ輪紋病の症状（教育用イラスト）",
      primaryCaption:
        "輪紋病（Botryosphaeria berengeriana f. sp. piricola）の同心輪紋を伴う果実腐敗、葉の同心円状病斑、枝・幹のイボ状病斑と胴枯。",
      src: "https://upload.wikimedia.org/wikipedia/commons/5/55/Apple_scab_2017_D.jpg",
      localSrc: "/portal/risk/images/diseases/apple-blotch.jpg",
      alt: "りんご果実の褐色病斑",
      caption: "果面の褐色病斑の例（輪紋病では同心円状の斑もみられます）。",
      credit: "Fructibus",
      license: "CC0",
      commonsPage: "https://commons.wikimedia.org/wiki/File:Apple_scab_2017_D.jpg",
    },
    "nashi:scab": {
      primaryLocalSrc: "/portal/risk/images/diseases/nashi-scab-symptoms.jpg",
      primaryAlt: "ニホンナシ黒星病の症状（教育用イラスト）",
      primaryCaption:
        "日本なし黒星病（Venturia nashicola）の葉・果実・新梢。すす状・かさぶた状病斑、裂果、枝の亀裂など。",
      src: "https://upload.wikimedia.org/wikipedia/commons/2/21/Venturia_pyrina_DK59_%282%29.jpg",
      alt: "梨黒星病の罹病葉（参考）",
      caption:
        "日本なし黒星病（Venturia nashicola）は展葉期に葉や若い果実へ黒褐色の斑点ができます。日本なし（Pyrus pyrifolia）の罹病写真が Commons 上に乏しいため、同様の葉症状の参考として Venturia pyrina（洋ナシ）の例を示します。",
      credit: "Jerzy Opioła",
      license: "CC BY-SA 4.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Venturia_pyrina_DK59_(2).jpg",
    },
    "nashi:red_spot": {
      primaryLocalSrc: "/portal/risk/images/diseases/nashi-red_spot-symptoms.jpg",
      primaryAlt: "ニホンナシ赤星病（ナシさび）の症状（教育用イラスト）",
      primaryCaption:
        "赤星病（Gymnosporangium asiaticum）の葉表の橙赤色病斑・性器、葉裏・果実・新梢の毛状銹子腔（aecium）と肥大。",
      src: "https://upload.wikimedia.org/wikipedia/commons/7/7f/Pear_Juniper_Rust1.jpg",
      alt: "ナシ葉の赤褐色〜橙色の病斑",
      caption:
        "赤星病は葉に赤褐色の星状斑が典型です。春先の湿りが続くと目立ちます。写真はナシ葉のさび（Gymnosporangium sabinae）による斑の参考例です。",
      credit: "Donsgarden",
      license: "CC BY-SA 3.0",
      commonsPage: "https://commons.wikimedia.org/wiki/File:Pear_Juniper_Rust1.jpg",
    },
    "nashi:blotch": {
      primaryLocalSrc: "/portal/risk/images/diseases/nashi-blotch-symptoms.jpg",
      primaryAlt: "ニホンナシ輪紋病の症状（教育用イラスト）",
      primaryCaption:
        "輪紋病（Botryosphaeria kuwatsukai）の同心輪紋を伴う果実の褐色軟化腐敗、葉の褐色斑、枝のイボ状・胴枯病斑。",
      src: "https://upload.wikimedia.org/wikipedia/commons/a/a3/Pear_hole_scab_2017_A3.jpg",
      alt: "ナシ果実の輪状・同心円状の病斑",
      caption:
        "熟期前後の果面に輪状・同心円状の病斑が出ることがあります。写真は果実の輪状病斑の参考例です（ホストは洋ナシ品種のことがあります）。",
      credit: "Fructibus",
      license: "CC0",
      commonsPage: "https://commons.wikimedia.org/wiki/File:Pear_hole_scab_2017_A3.jpg",
    },
    "nashi:black_spot": {
      primaryLocalSrc: "/portal/risk/images/diseases/nashi-black_spot-symptoms.jpg",
      primaryAlt: "ニホンナシ黒斑病の症状（教育用イラスト）",
      primaryCaption:
        "黒斑病（Alternaria alternata Japanese pear pathotype）の果実・葉の円形黒褐斑、新梢・枝の長楕円形病斑と枯死。",
      src: "https://upload.wikimedia.org/wikipedia/commons/3/36/Diseased_apple.jpg",
      alt: "黒色斑点のある果実",
      caption:
        "葉・果に黒色の斑点と落葉が進む病害です（近縁の果実病斑の参考イメージ）。",
      credit: "Bill Kasman",
      license: "CC0",
      commonsPage: "https://commons.wikimedia.org/wiki/File:Diseased_apple.jpg",
    },
    "nashi:valsa_canker": {
      primaryLocalSrc: "/portal/risk/images/diseases/nashi-valsa-symptoms.jpg",
      primaryAlt: "ニホンナシ腐らん病の症状（教育用イラスト）",
      primaryCaption:
        "腐らん病（Valsa ceratosperma）の幹部軟化腐敗・胞子角、枝の胴枯れ、葉の萎凋枯死。",
      src: "https://upload.wikimedia.org/wikipedia/commons/2/28/Ruhland%2C_Grenzstr._3%2C_Apfelbaum%2C_Baumkrebs_am_Stamm%2C_Nachwinter%2C_01.jpg",
      alt: "主幹のかんじょく（枝幹症状の参考）",
      caption:
        "主幹・枝の樹皮陥没・腐敗（なし腐らん病の枝幹症状の参考）。梨の *Valsa ceratosperma* 罹病写真が Commons 上に乏しいため、栽培りんごの幹かんじょくの例を示します（病原は写真記載どおりりんごの Baumkrebs 菌で、剪定痕など傷口からの侵入に注意）。",
      credit: "Wilhelm Zimmerling PAR",
      license: "CC BY-SA 4.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Ruhland,_Grenzstr._3,_Apfelbaum,_Baumkrebs_am_Stamm,_Nachwinter,_01.jpg",
    },
    "nashi:anthracnose": {
      primaryLocalSrc: "/portal/risk/images/diseases/nashi-anthracnose-symptoms.jpg",
      primaryAlt: "ニホンナシ炭疽病の症状（教育用イラスト）",
      primaryCaption:
        "炭疽病（Colletotrichum spp.）の果実の同心円状陥没斑と鮭肉色分生子塊、葉斑、枝・新梢の枯死。",
      src: "https://upload.wikimedia.org/wikipedia/commons/7/7f/Bitter_rot_on_a_Honeycrisp_apple.jpg",
      alt: "果実の腐敗型病斑",
      caption: "肥大期〜熟期に果面の黒褐色の腐敗斑が出やすい時期です（参考写真）。",
      credit: "Jesusistmeinhimmelunderde",
      license: "CC BY-SA 4.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Bitter_rot_on_a_Honeycrisp_apple.jpg",
    },
    "grape:downy_mildew": {
      primaryLocalSrc: "/portal/risk/images/diseases/grape-downy_mildew-symptoms.jpg",
      primaryAlt: "ブドウべと病の症状（教育用イラスト）",
      primaryCaption:
        "べと病（Plasmopara viticola）の葉表油浸状黄斑・裏面白カビ、幼果の褐変、新梢の肥厚と枯死。",
      src: "https://upload.wikimedia.org/wikipedia/commons/2/2b/Mildiou_vegne_foye_dizo.jpg",
      alt: "ぶどう葉のべと病（露菌病）症状",
      caption:
        "葉裏に白いカビ状の胞子束（べと）が出ます。黄化した斑から広がるのが典型です。",
      credit: "Vainstain",
      license: "CC BY-SA 4.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Mildiou_vegne_foye_dizo.jpg",
    },
    "grape:black_rot": {
      primaryLocalSrc: "/portal/risk/images/diseases/grape-black_rot-symptoms.jpg",
      primaryAlt: "ブドウ黒とう病の症状（教育用イラスト）",
      primaryCaption:
        "黒とう病（Guignardia bidwellii）の果粒病斑・ミイラ化、葉の黒縁斑、新梢の紡錘形陥没斑。",
      src: "https://upload.wikimedia.org/wikipedia/commons/1/1b/Guignardia_bidwellii_%28black_rot%29_on_grape_2.jpg",
      alt: "ぶどう果粒の黒とう病症状",
      caption: "若い果粒や葉に黒褐色の病斑が出て、進むとしおれ・硬化します。",
      credit: "Clemson University – USDA Cooperative Extension Slide Series（Bugwood.org）",
      license: "パブリックドメイン（USDA）",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Guignardia_bidwellii_(black_rot)_on_grape_2.jpg",
    },
    "grape:late_rot": {
      primaryLocalSrc: "/portal/risk/images/diseases/grape-late_rot-symptoms.jpg",
      primaryAlt: "ブドウ晩腐病の症状（教育用イラスト）",
      primaryCaption:
        "晩腐病（Colletotrichum gloeosporioides）の果粒大型褐斑・鮭肉色分生子塊、葉斑、新梢のかいようと枯死。",
      src: "https://upload.wikimedia.org/wikipedia/commons/2/2b/Botrytis_infected_grapes_in_Sauternes.jpg",
      alt: "熟期ぶどう房の果粒腐敗",
      caption:
        "収穫前後に果粒が褐変・腐敗します。写真は熟期果粒の腐敗例（Botrytis による参考症状。晩腐病でも同様に果粒腐敗が進みます）。",
      credit: "Thierry B (Flickr / Wikimedia Commons)",
      license: "CC BY 2.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Botrytis_infected_grapes_in_Sauternes.jpg",
    },
    "grape:gray_mold": {
      primaryLocalSrc: "/portal/risk/images/diseases/grape-gray_mold-symptoms.jpg",
      primaryAlt: "ブドウ灰色かび病の症状（教育用イラスト）",
      primaryCaption:
        "灰色かび病（Botrytis cinerea）の果粒軟腐と灰色カビ、葉縁褐斑、花穂の褐変と新梢枯死。",
      src: "https://upload.wikimedia.org/wikipedia/commons/b/b0/Botrytis_on_grapes.png",
      alt: "ぶどう果粒の灰色かび",
      caption: "花房や果粒に灰色のカビが発生します（傷口・多雨時に注意）。",
      credit: "Ninjatacoshell",
      license: "CC BY-SA 3.0",
      commonsPage: "https://commons.wikimedia.org/wiki/File:Botrytis_on_grapes.png",
    },
    "grape:anthracnose": {
      primaryLocalSrc: "/portal/risk/images/diseases/grape-anthracnose-symptoms.jpg",
      primaryAlt: "ブドウ褐斑病の症状（教育用イラスト）",
      primaryCaption:
        "褐斑病（Pseudocercospora vitis）の葉の多角形褐斑と早期落葉、果梗病斑、新梢の楕円形病斑。",
      src: "https://upload.wikimedia.org/wikipedia/commons/c/c1/Grapeanthracnose.jpg",
      alt: "ぶどうの褐斑病症状",
      caption: "葉・新梢・果に褐色斑とかいじ状の痕が出ます。",
      credit: "Clemson University – USDA Cooperative Extension Slide Series（Bugwood.org）",
      license: "CC BY 3.0 US",
      commonsPage: "https://commons.wikimedia.org/wiki/File:Grapeanthracnose.jpg",
    },
    "peach:bacterial_shot_hole": {
      primaryLocalSrc:
        "/portal/risk/images/diseases/peach-bacterial_shot_hole-symptoms.jpg",
      primaryAlt: "ももせん孔細菌病の症状（教育用イラスト）",
      primaryCaption:
        "せん孔細菌病（Xanthomonas arboricola pv. pruni）の葉の紫褐色斑点とせん孔・黄化、果実の陥没斑と樹脂漏出、枝の潰瘍と新梢枯死。",
      src: "https://upload.wikimedia.org/wikipedia/commons/d/d9/Xanthomonas_arboricola_pv._pruni_WF4.jpg",
      alt: "葉の細菌性斑点と穿孔",
      caption:
        "葉に褐色の斑点が穿孔し、落葉が進むことがあります。写真は Xanthomonas arboricola pv. pruni の葉斑（スモモ類の参考症状）。",
      credit: "Jerzy Opioła",
      license: "CC BY-SA 4.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Xanthomonas_arboricola_pv._pruni_WF4.jpg",
    },
    "peach:gray_spot": {
      primaryLocalSrc: "/portal/risk/images/diseases/peach-gray_spot-symptoms.jpg",
      primaryAlt: "もも灰星病の症状（教育用イラスト）",
      primaryCaption:
        "灰星病の果実褐変軟化と同心円状の粉状病斑・ミイラ果、花腐れ、枝枯病斑と樹脂漏出・新梢枯死（症状の目安）。",
      src: "https://upload.wikimedia.org/wikipedia/commons/e/e6/Peach_scab_and_its_control_%281917%29_%2814775998684%29.jpg",
      alt: "もも葉の斑点症状（参考）",
      caption:
        "葉表に灰褐色の星状〜斑点状の斑が出ます。USDA 技術資料（1917）のもも病害図版を参考にしています。",
      credit: "USDA Bulletin「Peach scab and its control」（Internet Archive）",
      license: "パブリックドメイン相当（No known copyright restrictions）",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Peach_scab_and_its_control_(1917)_(14775998684).jpg",
    },
    "peach:scab": {
      primaryLocalSrc: "/portal/risk/images/diseases/peach-scab-symptoms.jpg",
      primaryAlt: "もも黒星病の症状（教育用イラスト）",
      primaryCaption:
        "黒星病（Cladosporium carpophilum）の果実の黒緑色斑点とすす状病斑・裂果、葉の褐色斑点と黄化、新梢の楕円形病斑。",
      src: "https://upload.wikimedia.org/wikipedia/commons/4/4b/Peach_scab_and_its_control_%281917%29_%2814591872217%29.jpg",
      alt: "もも果実の黒星病症状",
      caption: "果実や葉に黒褐色の星状斑ができます。",
      credit: "USDA Bulletin「Peach scab and its control」（Internet Archive）",
      license: "パブリックドメイン相当（No known copyright restrictions）",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Peach_scab_and_its_control_(1917)_(14591872217).jpg",
    },
    "peach:leaf_curl": {
      primaryLocalSrc: "/portal/risk/images/diseases/peach-leaf_curl-symptoms.jpg",
      primaryAlt: "もも縮葉病の症状（教育用イラスト）",
      primaryCaption:
        "もも縮葉病（Taphrina deformans）の葉の肥厚・縮れと赤紅色変色、果実表面の凹凸と赤色斑、新梢の節間短縮と縮葉の叢生。",
      src: "https://upload.wikimedia.org/wikipedia/commons/b/b1/Taphrina_deformans_102005936.jpg",
      alt: "もも縮葉病の罹病葉",
      caption:
        "展葉期に新葉が赤みを帯び厚く縮れ、表面に白粉状の子実層が出る典型的なもも縮葉病（Taphrina deformans）の葉です。",
      credit: "iNaturalist 投稿者（photo 102005936）",
      license: "CC BY 4.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Taphrina_deformans_102005936.jpg",
    },
    "peach:anthracnose": {
      primaryLocalSrc: "/portal/risk/images/diseases/peach-anthracnose-symptoms.jpg",
      primaryAlt: "もも炭疽病の症状（教育用イラスト）",
      primaryCaption:
        "炭疽病（Colletotrichum gloeosporioides）の果実の陥没褐色病斑と鮭肉色分生子塊、葉の褐色斑点と黄化、枝の陥没病斑と花腐れ。",
      src: "https://upload.wikimedia.org/wikipedia/commons/0/0c/Peach-_Monilinia_fruit_rot_%28Brown_rot%29.jpg",
      alt: "もも果実の腐敗型病斑",
      caption:
        "肥大〜成熟期に果面の円形病斑と腐敗が進みます。写真は褐腐病（Monilinia）の果実症状例ですが、炭疽でも同様の果実斑点・腐敗が見られます。",
      credit: "Matt Borden",
      license: "CC BY-SA 2.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Peach-_Monilinia_fruit_rot_(Brown_rot).jpg",
    },
    "kiwi:bacterial_canker": {
      primaryLocalSrc:
        "/portal/risk/images/diseases/kiwi-bacterial_canker-symptoms.jpg",
      primaryAlt: "キウイかいよう病の症状（教育用イラスト）",
      primaryCaption:
        "かいよう病（Psa）の葉の褐色斑と黄色ハロー、枝・幹の潰瘍と赤褐色樹液（菌泥）の漏出、花蕾の褐変と新梢の萎凋・枯死。",
      src: "https://upload.wikimedia.org/wikipedia/commons/a/a6/Pseudomonas_syringae_pv._actinidiae_Takikawa_et_al._1989.jpg",
      alt: "ヘイワード品種キウイの罹病葉（Psa）",
      caption:
        "春に葉へ不整形の褐色斑と黄色ハローが出ます。写真はニュージーランド産ヘイワードの Psa 罹病葉です（かいよう病の典型例）。",
      credit: "Bevan Weir（New Zealand Fungarium PDD 103391）",
      license: "CC BY 4.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Pseudomonas_syringae_pv._actinidiae_Takikawa_et_al._1989.jpg",
    },
    "kiwi:fruit_soft_rot": {
      primaryLocalSrc: "/portal/risk/images/diseases/kiwi-fruit_soft_rot-symptoms.jpg",
      primaryAlt: "キウイ果実軟腐病の症状（教育用イラスト）",
      primaryCaption:
        "果実軟腐病（Botryosphaeria dothidea 等）の内部褐変軟化と外部病斑・柄子殻、追熟後の液状化、花落ち部からの感染と分生子飛散。",
      src: "https://upload.wikimedia.org/wikipedia/commons/6/6e/Monilia_sp._on_apple.jpg",
      alt: "果実の腐敗・果実ミュー（参考）",
      caption:
        "果実の軟化腐敗・ミュー化（梅雨〜夏季の樹上感染、貯蔵で内部軟化）。キウイ果実の Botryosphaeria 軟腐写真が Commons 上に乏しいため、糸状菌による果実腐敗の見え方の参考としてりんごの Monilia（褐腐）例を示します（キウイでは主因は Botryosphaeria dothidea 等）。りんご炭疽の参考写真（ビターロット）とは別画像です。",
      credit: "Mnolf",
      license: "CC BY-SA 2.0 / GFDL",
      commonsPage: "https://commons.wikimedia.org/wiki/File:Monilia_sp._on_apple.jpg",
    },
    "kiwi:gray_mold": {
      primaryLocalSrc: "/portal/risk/images/diseases/kiwi-gray_mold-symptoms.jpg",
      primaryAlt: "キウイ灰色かび病の症状（教育用イラスト）",
      primaryCaption:
        "灰色かび病（Botrytis cinerea）の果実の水浸状軟化と灰色カビ、葉の同心円状褐斑、花器の褐変と新梢の萎凋・枯死。",
      src: "https://upload.wikimedia.org/wikipedia/commons/b/b0/Botrytis_on_grapes.png",
      alt: "果粒の灰色かび",
      caption:
        "開花〜幼果・収穫前果実に灰色カビが発生します。写真はぶどう果粒の Botrytis cinerea 例（キウイでも花弁残留や傷口から同様の灰色カビが出ます）。",
      credit: "Ninjatacoshell",
      license: "CC BY-SA 3.0",
      commonsPage: "https://commons.wikimedia.org/wiki/File:Botrytis_on_grapes.png",
    },
    "kiwi:phytophthora": {
      primaryLocalSrc: "/portal/risk/images/diseases/kiwi-phytophthora-symptoms.jpg",
      primaryAlt: "キウイ疫病（根腐・潰瘍）の症状（教育用イラスト）",
      primaryCaption:
        "疫病（Phytophthora cactorum 等）の主幹・株元の樹脂状滲出と潰瘍、細根の褐変腐敗、地上部の黄化・萎凋と樹勢低下。",
      src: "https://upload.wikimedia.org/wikipedia/commons/e/e9/Rhododendron-Phytophthora_Root_Rot_%282%29.jpg",
      alt: "根腐・褐変した根系",
      caption:
        "根域の過湿で根が褐変・腐敗し樹勢が低下します。キウイでも排水不良時に Phytophthora 系が根幹を侵します。写真はシャクナゲの根腐れ（Phytophthora）の参考例です。",
      credit: "Jerzy Opioła",
      license: "CC BY-SA 4.0",
      commonsPage:
        "https://commons.wikimedia.org/wiki/File:Rhododendron-Phytophthora_Root_Rot_(2).jpg",
    },
  };

  function get(diseaseId) {
    return PHOTOS[diseaseId] ?? null;
  }

  /**
   * @param {string} diseaseId
   * @param {{ figureClass?: string, captionClass?: string, creditClass?: string }} [opts]
   */
  function renderHtml(diseaseId, opts = {}) {
    const photo = get(diseaseId);
    if (!photo) return "";
    const figureClass = opts.figureClass ?? "orchard-disease-sample-photo";
    const captionClass = opts.captionClass ?? "orchard-disease-sample-caption";
    const creditClass = opts.creditClass ?? "orchard-disease-sample-credit";
    const parts = [];

    if (photo.primaryLocalSrc) {
      parts.push(`<figure class="${figureClass} orchard-disease-sample-photo--primary">
      <img src="${escapeAttr(photo.primaryLocalSrc)}" alt="${escapeAttr(photo.primaryAlt || photo.alt)}" loading="lazy" width="640" height="480">
      <figcaption>
        <span class="${captionClass}">${escapeAttr(photo.primaryCaption || photo.caption)}</span>
        <span class="${creditClass}">${escapeAttr(ILLUST_CREDIT)}（${escapeAttr(ILLUST_LICENSE)}）</span>
      </figcaption>
    </figure>`);
    }

    const fallbackAttr = photo.localSrc
      ? ` data-fallback-src="${escapeAttr(photo.localSrc)}"`
      : "";
    parts.push(`<figure class="${figureClass} orchard-disease-sample-photo--commons">
      <img src="${escapeAttr(photo.src)}"${fallbackAttr} alt="${escapeAttr(photo.alt)}" loading="lazy" width="640" height="480">
      <figcaption>
        <span class="${captionClass}">${escapeAttr(photo.caption)}</span>
        <span class="${creditClass}">出典: <a href="${escapeAttr(photo.commonsPage)}" target="_blank" rel="noopener noreferrer">${escapeAttr(photo.credit)}</a>（${escapeAttr(photo.license)}・Wikimedia Commons）</span>
      </figcaption>
    </figure>`);

    return parts.join("");
  }

  function escapeAttr(text) {
    return String(text ?? "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function bindFallback(host) {
    if (!host) return;
    host.querySelectorAll(".orchard-disease-sample-photo img, .apple-risk-sample-photo img").forEach(
      (img) => {
        img.addEventListener(
          "error",
          () => {
            const fallback = img.getAttribute("data-fallback-src");
            if (fallback && !img.dataset.fallbackTried) {
              img.dataset.fallbackTried = "1";
              img.src = fallback;
            }
          },
          { once: true }
        );
      }
    );
  }

  return { PHOTOS, get, renderHtml, bindFallback };
})();

if (typeof globalThis !== "undefined") {
  globalThis.OrchardDiseaseSamplePhotos = OrchardDiseaseSamplePhotos;
}
