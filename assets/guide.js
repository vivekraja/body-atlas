/* Educational guide only. Matching a name never supplies a reference interval, unit, value, diagnosis or treatment goal. */
(() => {
  'use strict';
  const systems = {
    heart: {title:'Heart & vessels',about:'Blood lipids can help estimate future cardiovascular risk. They cannot show a blockage or measure how strongly the heart pumps.'},
    blood: {title:'Blood cells',about:'Counts describe circulating cells that carry oxygen, help fight infections and seal damaged vessels. A percentage can change when another type of cell changes.'},
    liver: {title:'Liver',about:'The liver processes bilirubin and makes proteins. Some enzymes also come from muscle and bone. These results need to be interpreted together.'},
    pancreas: {title:'Blood sugar',about:'Insulin from the pancreas helps cells use glucose. Blood glucose and HbA1c describe sugar exposure. They do not directly measure pancreatic function.'},
    kidneys: {title:'Kidneys',about:'Kidneys filter waste from the blood. Diet, muscle mass and hydration can also affect blood measurements.'},
    bladder: {title:'Urinary tract',about:'Urine forms in the kidneys and collects in the bladder. A finding can relate to either organ, blood chemistry or how the sample was collected.'},
    thyroid: {title:'Thyroid',about:'Thyroid hormones help regulate energy use. The pituitary gland in the brain sends a signal called TSH that helps control thyroid hormone production.'},
    brain: {title:'Brain & nerves',about:'Vitamin B12 helps maintain nerves and form red blood cells. Its blood level alone cannot show whether nerves are damaged.'},
    lungs: {title:'Lungs',about:'The lungs move oxygen into the blood and remove carbon dioxide. Routine blood counts alone cannot measure lung function.'},
    gut: {title:'Digestion',about:'The digestive tract absorbs nutrients. Many other factors affect the amount found in a blood sample.'},
    bones: {title:'Bones',about:'Vitamin D helps the body absorb calcium for bones. A vitamin D blood test cannot measure bone density.'},
    whole: {title:'Whole body',about:'Some tests involve several systems. Electrolytes, for example, help regulate fluid balance, nerve signals, muscles and heart rhythm. Unrecognized tests stay here for review.'}
  };
  const sources = {
    "ehb": ["Hemoglobin test · MedlinePlus","https://medlineplus.gov/lab-tests/hemoglobin-test/"],
    "erbc": ["Red blood cell count · MedlinePlus","https://medlineplus.gov/lab-tests/red-blood-cell-rbc-count/"],
    "ehct": ["Hematocrit test · MedlinePlus","https://medlineplus.gov/lab-tests/hematocrit-test/"],
    "eidx": ["Red blood cell indices · MedlinePlus","https://medlineplus.gov/lab-tests/red-blood-cell-rbc-indices/"],
    "erdw": ["Red cell distribution width · MedlinePlus","https://medlineplus.gov/lab-tests/rdw-red-cell-distribution-width/"],
    "ediff": ["Blood differential · MedlinePlus","https://medlineplus.gov/lab-tests/blood-differential/"],
    "eplt": ["Platelet tests · MedlinePlus","https://medlineplus.gov/lab-tests/platelet-tests/"],
    "empv": ["Mean platelet volume · MedlinePlus","https://medlineplus.gov/lab-tests/mpv-blood-test/"],
    "eferr": ["Ferritin blood test · MedlinePlus","https://medlineplus.gov/lab-tests/ferritin-blood-test/"],
    "eepi": ["Epithelial cells in urine · MedlinePlus","https://medlineplus.gov/lab-tests/epithelial-cells-in-urine/"],
    "ecrys": ["Crystals in urine · MedlinePlus","https://medlineplus.gov/lab-tests/crystals-in-urine/"],
    "euro": ["Urobilinogen in urine · MedlinePlus","https://medlineplus.gov/lab-tests/urobilinogen-in-urine/"],
    "ehema": ["Blood in urine · MedlinePlus","https://medlineplus.gov/lab-tests/blood-in-urine/"],
    "enit": ["Nitrites in urine · MedlinePlus","https://medlineplus.gov/lab-tests/nitrites-in-urine/"],
    "egluc": ["Glucose in urine · MedlinePlus","https://medlineplus.gov/lab-tests/glucose-in-urine-test/"],
    "ebili": ["Bilirubin in urine · MedlinePlus","https://medlineplus.gov/lab-tests/bilirubin-in-urine/"],
    "eprot": ["Protein in urine · MedlinePlus","https://medlineplus.gov/lab-tests/protein-in-urine/"],
    "eket": ["Ketones in urine · MedlinePlus","https://medlineplus.gov/lab-tests/ketones-in-urine/"],
    "emono": ["Monocyte disorders · MSD Manual","https://www.msdmanuals.com/home/blood-disorders/white-blood-cell-disorders/monocyte-disorders"],
    "eeos": ["Eosinophilic disorders · MSD Manual","https://www.msdmanuals.com/home/blood-disorders/white-blood-cell-disorders/eosinophilic-disorders"],
    "ebaso": ["Basophilic disorders · MSD Manual","https://www.msdmanuals.com/home/blood-disorders/white-blood-cell-disorders/basophilic-disorders"],
    "eanc": ["Neutropenia · MSD Manual","https://www.msdmanuals.com/home/blood-disorders/white-blood-cell-disorders/neutropenia"],
    "ealc": ["Lymphocytopenia · MSD Manual","https://www.msdmanuals.com/home/blood-disorders/white-blood-cell-disorders/lymphocytopenia"],
    "etypes": ["Blood differential test · MedlinePlus","https://medlineplus.gov/ency/article/003657.htm"],
    "eurine": ["Urinalysis · MedlinePlus","https://medlineplus.gov/ency/article/003579.htm"],
    "eph": ["Urine pH test · MedlinePlus","https://medlineplus.gov/ency/article/003583.htm"],
    "ecasts": ["Urinary casts · MedlinePlus","https://medlineplus.gov/ency/article/003586.htm"],
    "epdw": ["Platelet indices · Royal College of Pathologists of Australasia","https://www.rcpa.edu.au/manuals/rcpa-manual/pathology-tests/p/platelet-indices"],
    "eiron": ["Iron fact sheet · NIH Office of Dietary Supplements","https://ods.od.nih.gov/factsheets/Iron-Consumer/"],
    "eua": ["Office-based urinalysis · American Family Physician","https://www.aafp.org/pubs/afp/issues/2022/0700/office-based-urinalysis.html"],
    "enhs": ["Blood in urine · NHS","https://www.nhs.uk/symptoms/blood-in-urine/"],
    "eyeast": ["Fungal urinary tract infections · MSD Manual","https://www.msdmanuals.com/professional/infectious-diseases/urinary-tract-infections/fungal-urinary-tract-infections"],
    "eabc": ["Evaluation of patients with leukocytosis · American Family Physician","https://www.aafp.org/pubs/afp/issues/2015/1201/p1004.html"],
    "ewbc": ["White blood count · MedlinePlus","https://medlineplus.gov/lab-tests/white-blood-count-wbc/"],
    "esg": ["Urine specific gravity test · MedlinePlus","https://medlineplus.gov/ency/article/003587.htm"],
    "euacr": ["Urine albumin-creatinine ratio · National Kidney Foundation","https://www.kidney.org/kidney-topics/urine-albumin-creatinine-ratio-uacr"],
    "range": ["Understanding lab results · MedlinePlus","https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/"],
    "lip": ["Cholesterol levels · MedlinePlus","https://medlineplus.gov/lab-tests/cholesterol-levels/"],
    "trig": ["Triglycerides · MedlinePlus","https://medlineplus.gov/lab-tests/triglycerides-test/"],
    "lft": ["Liver function tests · MedlinePlus","https://medlineplus.gov/lab-tests/liver-function-tests/"],
    "bil": ["Bilirubin · MedlinePlus","https://medlineplus.gov/lab-tests/bilirubin-blood-test/"],
    "protein": ["Total protein and A/G ratio · MedlinePlus","https://medlineplus.gov/lab-tests/total-protein-and-albumin-globulin-a-g-ratio/"],
    "ast": ["AST test · MedlinePlus","https://medlineplus.gov/lab-tests/ast-test/"],
    "alt": ["ALT test · MedlinePlus","https://medlineplus.gov/lab-tests/alt-blood-test/"],
    "alp": ["Alkaline phosphatase · MedlinePlus","https://medlineplus.gov/lab-tests/alkaline-phosphatase/"],
    "ggt": ["GGT test · MedlinePlus","https://medlineplus.gov/lab-tests/gamma-glutamyl-transferase-ggt-test/"],
    "bun": ["Blood urea nitrogen · MedlinePlus","https://medlineplus.gov/lab-tests/bun-blood-urea-nitrogen/"],
    "cr": ["Creatinine test · MedlinePlus","https://medlineplus.gov/lab-tests/creatinine-test/"],
    "ua": ["Uric acid test · MedlinePlus","https://medlineplus.gov/lab-tests/uric-acid-test/"],
    "ele": ["Electrolytes · MedlinePlus","https://medlineplus.gov/lab-tests/electrolyte-panel/"],
    "tsh": ["TSH test · MedlinePlus","https://medlineplus.gov/lab-tests/tsh-thyroid-stimulating-hormone-test/"],
    "dnih": ["Vitamin D · NIH Office of Dietary Supplements","https://ods.od.nih.gov/factsheets/VitaminD-Consumer/"],
    "dtest": ["Vitamin D test · MedlinePlus","https://medlineplus.gov/lab-tests/vitamin-d-test/"],
    "bnih": ["Vitamin B12 · NIH Office of Dietary Supplements","https://ods.od.nih.gov/factsheets/VitaminB12-Consumer/"],
    "btest": ["Assessing vitamin B12 status · NIH","https://ods.od.nih.gov/factsheets/vitaminb12-healthprofessional/"],
    "sugar": ["Diabetes tests and diagnosis · NIDDK","https://www.niddk.nih.gov/health-information/diabetes/overview/tests-diagnosis"],
    "a1c": ["The A1C test · NIDDK","https://www.niddk.nih.gov/health-information/diabetes/overview/tests-diagnosis/a1c-test"],
    "sup": ["Diabetes and dietary supplements · NCCIH","https://www.nccih.nih.gov/health/diabetes-and-dietary-supplements-what-you-need-to-know"],
    "aha": ["Cholesterol and lifestyle · American Heart Association","https://www.heart.org/en/health-topics/cholesterol/prevention-and-treatment-of-high-cholesterol-hyperlipidemia"],
    "mayo": ["Bilirubin blood test · Mayo Clinic","https://www.mayoclinic.org/tests-procedures/bilirubin/about/pac-20393041"],
    "thy": ["Thyroid function tests · American Thyroid Association","https://www.thyroid.org/thyroid-function-tests/"],
    "emergency": ["Recognizing medical emergencies · MedlinePlus","https://medlineplus.gov/ency/article/001927.htm"]
  };
  const records = {
    "hb": {"key":"blood","label":"Hemoglobin","what":"Hemoglobin is the protein that carries oxygen inside red blood cells.","high":"Dehydration can concentrate the blood, and living at altitude can increase hemoglobin production.","low":"Blood loss, low iron stores or reduced red cell production can limit oxygen delivery.","step":"Ask if a ferritin test to check iron stores would help before considering an iron supplement.","refs":["ehb","eferr","eiron"]},
    "rbc": {"key":"blood","label":"Red blood cell count","what":"This counts the red cells carrying oxygen in a given volume of blood.","high":"Dehydration or living at altitude can raise the count.","low":"Blood loss or reduced production in the bone marrow can lower the count.","step":"Mention any recent bleeding or blood donations when reviewing the count.","refs":["erbc","eiron"]},
    "hct": {"key":"blood","label":"Hematocrit","what":"Hematocrit measures what percentage of blood volume consists of red cells.","high":"The percentage can rise when blood contains less fluid or more red cells.","low":"Blood loss or extra fluid in the bloodstream can reduce this percentage.","step":"Follow your usual fluid guidance before repeat testing so hydration changes affect the comparison less.","refs":["ehct"]},
    "mcv": {"key":"blood","label":"Mean corpuscular volume","what":"Mean corpuscular volume measures the average size of red cells.","high":"Larger cells may reflect low vitamin B12 or folate, or a liver condition.","low":"Smaller cells can occur with iron deficiency or inherited conditions such as thalassemia.","step":"Review cell size alongside hemoglobin before deciding whether nutrient tests would help.","refs":["eidx","erdw"]},
    "mch": {"key":"blood","label":"Mean corpuscular hemoglobin","what":"Mean corpuscular hemoglobin estimates how much hemoglobin each red cell carries on average.","high":"Larger cells can carry more hemoglobin, sometimes with a B vitamin deficiency.","low":"Less hemoglobin per cell may reflect limited iron availability.","step":"Pair iron-rich foods such as lentils with vitamin C from tomatoes or citrus to help absorb iron.","refs":["eidx","eiron"]},
    "mchc": {"key":"blood","label":"Mean corpuscular hemoglobin concentration","what":"Mean corpuscular hemoglobin concentration describes how densely hemoglobin is packed inside red cells.","high":"Some changes in red cell shape or breakdown can increase this concentration.","low":"Iron deficiency and some inherited blood conditions can reduce this concentration.","step":"Ask whether an unexpected value warrants repeating the blood count before taking supplements.","refs":["eidx","eiron"]},
    "rdw": {"key":"blood","label":"Red cell distribution width","what":"Red cell distribution width describes how much red cells vary in size.","high":"A wider range of sizes can accompany iron deficiency or other forms of anemia.","low":"The cells are more alike in size, which usually needs no action.","step":"Compare this figure with average red cell size and hemoglobin on future blood counts.","refs":["erdw"]},
    "wbc": {"key":"blood","label":"White blood cell count","what":"This counts all the white cells that help the body fight infection.","high":"Infection, inflammation, stress or certain medicines can raise the total.","low":"Some viral infections and medicines can lower the number of circulating white cells.","step":"Tell your clinician about recent illnesses and medicines that might affect this count.","refs":["ewbc","ediff"]},
    "neut": {"key":"blood","label":"Neutrophils (%)","what":"This is the share of white cells that are neutrophils, which respond quickly to bacteria.","high":"Bacterial infections and physical stress can increase their share.","low":"A viral illness or an increase in other white cells can reduce their share.","step":"Check the absolute neutrophil count for a clearer picture of infection risk.","refs":["etypes","eanc","ediff"]},
    "lymph": {"key":"blood","label":"Lymphocytes (%)","what":"This is the share of white cells that are lymphocytes, which help make antibodies and fight viruses.","high":"Some viral infections increase this proportion.","low":"An increase in other white cells can reduce this percentage even when lymphocyte numbers are stable.","step":"Compare this percentage with the absolute lymphocyte count, especially after a recent illness.","refs":["etypes","ediff","ealc"]},
    "mono": {"key":"blood","label":"Monocytes (%)","what":"This is the share of white cells that are monocytes, which help remove germs and damaged tissue.","high":"Their share can rise with infection or when other white cell types decrease.","low":"A smaller proportion can simply reflect an increase in another type of white cell.","step":"Check the absolute monocyte count before drawing conclusions from the percentage.","refs":["emono","etypes","eabc"]},
    "eos": {"key":"blood","label":"Eosinophils (%)","what":"This shows the share of white cells involved in allergies and defense against some parasites.","high":"Allergies, asthma or certain parasites may increase this share.","low":"Steroid medicines or an increase in other white cell types can reduce the percentage.","step":"Compare the absolute count and mention any wheezing, rash or new medicines to your clinician.","refs":["eeos","eabc","etypes"]},
    "baso": {"key":"blood","label":"Basophils (%)","what":"This is the share of white cells that are basophils, which release chemicals during allergic reactions.","high":"Allergic reactions or inflammation can increase this share.","low":"Basophils are scarce, so a very small percentage can be expected.","step":"If the percentage changes, check the absolute count and note any recent allergic symptoms.","refs":["ediff","etypes","ebaso"]},
    "anc": {"key":"blood","label":"Absolute neutrophil count","what":"The absolute neutrophil count measures how many of these infection-fighting cells are in a given blood volume.","high":"The number can rise with infection, inflammation or physical stress.","low":"Some medicines or viruses can lower the count, and very low levels increase infection risk.","step":"Seek immediate medical care for fever if a clinician has told you your neutrophil count is very low.","refs":["eanc","eabc"]},
    "alc": {"key":"blood","label":"Absolute lymphocyte count","what":"This measures how many lymphocytes circulate in a given volume of blood.","high":"The immune response to a virus can temporarily raise the count.","low":"Certain infections, poor nutrition and some treatments can lower the count.","step":"Mention frequent or unusual infections when discussing the blood count.","refs":["ealc","eabc"]},
    "amc": {"key":"blood","label":"Absolute monocyte count","what":"This measures how many monocytes are in a given volume of blood.","high":"Ongoing infection or inflammation can increase the number of monocytes.","low":"Some infections and treatments that slow blood cell production can reduce their number.","step":"Ask about repeat testing if changes persist or you have unexplained fevers.","refs":["emono","eabc"]},
    "aec": {"key":"blood","label":"Absolute eosinophil count","what":"This measures how many eosinophils circulate in a given volume of blood.","high":"Allergies, reactions to medicines and some parasitic infections can increase the count.","low":"Steroid medicines can reduce the count, often without health consequences.","step":"If the count stays high, review symptoms, medicines and relevant travel with your clinician.","refs":["eeos","eabc"]},
    "abc": {"key":"blood","label":"Absolute basophil count","what":"This counts basophils, white cells involved in allergic reactions, in a given volume of blood.","high":"Allergic or inflammatory conditions can raise the count.","low":"A small count is common and can fall further during an acute infection.","step":"Ask about a persistent rise, especially if other blood counts also change.","refs":["ebaso","eabc","ediff"]},
    "plt": {"key":"blood","label":"Platelet count","what":"This counts platelets, tiny cell fragments that help seal damaged blood vessels.","high":"Infection or blood loss can temporarily raise the count.","low":"Some viral illnesses can lower the count, increasing bleeding risk when levels are very low.","step":"Report unexplained bruising or unusual bleeding to your clinician.","refs":["eplt"]},
    "mpv": {"key":"blood","label":"Mean platelet volume","what":"Mean platelet volume measures the average size of platelets.","high":"Larger platelets can mean the bone marrow is releasing more young platelets.","low":"Smaller platelets may reflect slower production of new platelets.","step":"Interpret platelet size together with the platelet count and any bleeding symptoms.","refs":["empv","eplt"]},
    "pdw": {"key":"blood","label":"Platelet distribution width","what":"Platelet distribution width describes how much platelets vary in size.","high":"A wider spread means there is a greater mix of small and large platelets.","low":"A narrower spread means platelets are more similar in size.","step":"Use the reporting lab’s range when comparing results because different instruments can give different readings.","refs":["epdw","empv"]},
    "color": {"key":"bladder","label":"Urine colour","what":"The lab checks the urine’s colour by eye.","high":"Foods, medicines, concentrated urine and blood can change its colour.","low":"Pale yellow is common and reflects natural pigments diluted in water.","step":"Seek prompt medical advice if urine appears bloody, even on one occasion.","refs":["eurine","eua","enhs"]},
    "clarity": {"key":"bladder","label":"Urine clarity","what":"This describes how clear or cloudy the urine looks.","high":"Cloudiness may come from crystals, cells or infection.","low":"Clear urine has little visible cloudiness, although a microscope may still detect cells.","step":"For a repeat sample, follow the lab’s collection instructions and return the specimen promptly.","refs":["eurine","eua"]},
    "sg": {"key":"bladder","label":"Urine specific gravity","what":"Specific gravity estimates how concentrated the urine is compared with water.","high":"Fluid loss or extra dissolved substances such as glucose can increase the reading.","low":"Recent fluid intake can dilute urine, while persistently low values may reflect difficulty concentrating urine.","step":"Follow your usual fluid plan unless the lab gives special instructions for the sample.","refs":["esg","eua"]},
    "ph": {"key":"bladder","label":"Urine pH","what":"Urine pH shows how acidic or alkaline a sample is.","high":"Some foods, medicines and urinary infections can make urine more alkaline.","low":"A diet high in protein can make urine more acidic.","step":"If you have recurrent kidney stones, ask how urine pH relates to your particular stone type.","refs":["eph","eua"]},
    "ugluc": {"key":"bladder","label":"Urine glucose","what":"This checks for glucose that passed from the blood into the urine.","high":"High blood glucose or certain diabetes medicines can cause sugar to appear in urine.","low":"A negative urine test means the sample contained no detectable glucose. Blood glucose may still be elevated.","step":"Use blood glucose tests to assess blood sugar and tell your clinician about any diabetes medicines.","refs":["egluc","eua"]},
    "uprot": {"key":"bladder","label":"Urine protein","what":"Routine urine strips check for leaked protein, especially albumin. Quantitative urine measurements use other methods.","high":"Fever or exercise can cause a temporary increase, while persistent protein can signal kidney problems.","low":"A negative urine strip can miss small amounts of albumin.","step":"Ask whether a urine albumin-to-creatinine ratio would be useful if you have kidney risk factors.","refs":["eprot","eua","euacr"]},
    "ket": {"key":"bladder","label":"Urine ketones","what":"Ketones are substances the body makes when it uses fat for energy.","high":"Fasting or a low-carbohydrate diet can produce ketones, and high levels can be dangerous with diabetes.","low":"A negative result means the strip found no detectable ketones of the types it measures.","step":"Seek emergency care if high ketones occur with vomiting or difficulty breathing.","refs":["eket","eua"]},
    "ublood": {"key":"bladder","label":"Urine blood strip","what":"The urine strip reacts to a pigment found in red blood cells and muscle.","high":"Red cells, free hemoglobin or a muscle protein can trigger a positive result.","low":"A negative strip can occur even when the microscope shows a few red cells.","step":"Compare this result with microscopy and seek prompt medical advice for visible blood in urine.","refs":["ehema","eua","enhs"]},
    "ubili": {"key":"bladder","label":"Urine bilirubin","what":"This checks for a form of bilirubin, a pigment processed by the liver, that dissolves in water.","high":"A positive result can indicate a liver problem or blocked bile flow.","low":"Urine usually contains no detectable bilirubin.","step":"Tell a clinician promptly about yellowing of the eyes or skin, especially with dark urine.","refs":["ebili","eua"]},
    "uro": {"key":"bladder","label":"Urine urobilinogen","what":"Gut bacteria make urobilinogen from bilirubin, and a small amount normally passes into urine.","high":"High amounts can occur with liver problems or rapid red cell breakdown, while absent levels may reflect blocked bile flow.","low":"A usual result is consistent with small amounts passing into the urine.","step":"Review unexpected findings alongside bilirubin and other liver tests.","refs":["euro"]},
    "le": {"key":"bladder","label":"Urine leukocyte esterase","what":"This strip checks for an enzyme released by white blood cells in urine.","high":"A positive test can suggest inflammation or infection, although contamination can affect it.","low":"A negative test makes inflammation less likely but cannot exclude infection.","step":"Mention burning or frequent urination to your clinician even if the strip is negative.","refs":["eua","enit"]},
    "nit": {"key":"bladder","label":"Urine nitrite","what":"The test looks for nitrite, which some bacteria make from nitrate in urine.","high":"A positive result supports a possible bacterial infection, particularly with urinary symptoms.","low":"Some bacteria make no nitrite, and frequent urination may leave too little time for it to form.","step":"If symptoms continue, ask whether a urine culture would help.","refs":["enit","eua"]},
    "pus": {"key":"bladder","label":"Urine white cells","what":"White cells or pus cells can be counted in urine, often in a small area under high magnification.","high":"More cells may reflect urinary inflammation, infection or irritation from stones.","low":"Few or no cells suggest little evidence of inflammation in the sample.","step":"Seek medical advice if you develop burning, urinary urgency or fever.","refs":["eua","enit"]},
    "urbc": {"key":"bladder","label":"Urine red cells","what":"This counts red blood cells in urine, often in a small area under high magnification.","high":"Vigorous exercise, stones, infection and other urinary conditions may increase the count.","low":"Few or no cells suggest little evidence of bleeding in the sample.","step":"Ask about repeating a clean-catch sample if the count crosses the lab range or stays raised.","refs":["ehema","eua","enhs"]},
    "epi": {"key":"bladder","label":"Urine epithelial cells","what":"Epithelial cells come from the urinary tract lining or nearby skin.","high":"Larger numbers can reflect sample contamination or urinary problems, depending on cell type.","low":"A few shed cells are common and usually expected.","step":"For a clean catch, collect the middle part of the urine stream as instructed by the lab.","refs":["eepi"]},
    "casts": {"key":"bladder","label":"Urine casts","what":"Casts are tiny moulds of protein or cells formed inside kidney tubules.","high":"Some protein casts are harmless, while casts containing blood cells may point to kidney inflammation or bleeding.","low":"Seeing no casts is common and expected.","step":"If casts appear on a future report, ask which type the lab identified.","refs":["ecasts"]},
    "crystals": {"key":"bladder","label":"Urine crystals","what":"The microscope checks for solids that can form from dissolved substances in urine.","high":"Small amounts may be harmless, while certain types or quantities can raise kidney stone risk.","low":"A sample without visible crystals cannot rule out a kidney stone.","step":"If you have had stones, ask which crystal types matter for your stone history.","refs":["ecrys","eua"]},
    "yeast": {"key":"bladder","label":"Urine yeast","what":"The lab can look for yeast, a type of fungus, in urine under a microscope.","high":"Yeast can come from contamination, grow without causing illness or sometimes cause infection.","low":"No visible yeast means the lab saw none in the areas examined.","step":"Discuss urinary symptoms with a clinician before considering any antifungal product.","refs":["eyeast"]},
    "bacteria": {"key":"bladder","label":"Urine bacteria","what":"The lab can look for bacteria in urine under a microscope. A urine culture is a different test.","high":"Bacteria may come from contamination or infection, and symptoms help tell these apart.","low":"The microscope may miss small numbers of bacteria.","step":"If you have urinary symptoms, ask whether a urine culture is needed.","refs":["eua","enit"]},
    "vitd": {"key":"bones","label":"Vitamin D (25-OH)","what":"The lab measures 25-hydroxyvitamin D, the main circulating form used to assess vitamin D supply.","high":"Excessive supplementation can raise levels too far, causing high blood calcium and sometimes kidney problems.","low":"Limited sun exposure, low intake or poor absorption can contribute. Sustained low levels may cause bone pain or muscle weakness.","step":"Bring a list of any vitamin D or calcium products you take to your next visit. Ask whether you need a supplement and avoid taking high doses on your own.","refs":["dtest","dnih"]},
    "b12": {"key":"brain","label":"Vitamin B12","what":"This measures circulating vitamin B12. Your body needs B12 to make blood cells and maintain the protective covering of nerves. The brain view illustrates that connection.","high":"B12 supplements or injections can raise the reading. An unexplained elevation can warrant a review of other health conditions.","low":"Low intake, poor absorption and some medicines can reduce B12. Numbness or tingling can occur even without large red cells.","step":"Ask whether a methylmalonic acid (MMA) test would help clarify an uncertain result. Seek prompt advice for numbness, tingling or balance changes.","refs":["bnih","btest"]},
    "a1c": {"key":"pancreas","label":"HbA1c","what":"The share of hemoglobin with glucose attached reflects roughly two to three months of blood sugar.","high":"More glucose exposure can raise the value. Iron deficiency can sometimes make it read higher.","low":"Lower average glucose or a shorter red cell lifespan can lower it.","step":"Ask whether a change in red cell turnover could affect the reading and whether another glucose test could help.","refs":["a1c","sugar"]},
    "eag": {"key":"pancreas","label":"Average glucose (eAG)","what":"This converts HbA1c to familiar glucose units to describe a longer-term average.","high":"A higher HbA1c gives a higher estimate.","low":"A lower HbA1c gives a lower estimate, which can hide day-to-day swings.","step":"Compare this estimate with longer-term glucose averages. A fasting value measures a different point in time.","refs":["a1c"]},
    "glu": {"key":"pancreas","label":"Fasting glucose","what":"Blood sugar measured after an overnight fast gives a snapshot before eating.","high":"Insulin resistance, stress or illness can raise it.","low":"Long fasting or some medicines can lower glucose. Very low glucose can cause sweating or confusion.","step":"If safe for you, build a short walk after a meal into your day.","refs":["sugar","sup"]},
    "tc": {"key":"heart","label":"Total cholesterol","what":"This adds up cholesterol carried by different particles in blood.","high":"High values may reflect more LDL, more HDL or both.","low":"Lower values often reflect lower LDL. Unexpectedly low values can accompany illness or poor nutrition.","step":"Check the breakdown into LDL, HDL and non-HDL before setting goals.","refs":["lip","aha"]},
    "tg": {"key":"heart","label":"Triglycerides","what":"These fats store energy from food and circulate in blood.","high":"Extra calories, alcohol and high blood sugar may raise them. Very high levels can inflame the pancreas.","low":"Lower levels often accompany activity or dietary changes. Very low values can occur with poor absorption.","step":"Try water instead of a sweetened drink at meals.","refs":["trig","aha"]},
    "hdl": {"key":"heart","label":"HDL cholesterol","what":"HDL particles carry cholesterol back toward the liver.","high":"Higher levels can accompany lower risk, but do not cancel out LDL exposure.","low":"Lower levels are associated with increased cardiovascular risk and can accompany smoking or inactivity.","step":"Discuss an activity plan and tobacco avoidance. Review overall cardiovascular risk before considering supplements.","refs":["lip","aha"]},
    "ldl": {"key":"heart","label":"LDL cholesterol","what":"This measures or estimates the cholesterol carried by LDL particles, which can deposit it in artery walls.","high":"Higher long-term exposure makes plaque buildup more likely.","low":"Lower levels generally mean less LDL exposure and may reflect treatment or diet.","step":"Replace some butter or ghee with unsaturated oils and add soluble fibre from oats or beans.","refs":["lip","aha"]},
    "vldl": {"key":"heart","label":"VLDL cholesterol","what":"This estimates cholesterol carried by particles that transport triglycerides from the liver.","high":"Higher values often track higher triglycerides and can contribute to cardiovascular risk.","low":"Lower values often follow lower triglycerides and rarely need raising.","step":"Limit sugary drinks and review triglycerides at the next lipid check.","refs":["lip","trig"]},
    "tch": {"key":"heart","label":"Total / HDL ratio","what":"This divides total cholesterol by HDL, combining two results into one number.","high":"A higher total or a lower HDL can increase the ratio.","low":"Lower total cholesterol or higher HDL can reduce it. The ratio can mask elevated LDL.","step":"Discuss LDL and non-HDL together with blood pressure and family history.","refs":["lip","aha"]},
    "ldh": {"key":"heart","label":"LDL / HDL ratio","what":"LDL divided by HDL compares two cholesterol carriers.","high":"More LDL or less HDL raises the ratio.","low":"Less LDL or more HDL lowers it. The underlying values matter separately.","step":"Use the absolute LDL measurement when discussing prevention with your clinician.","refs":["lip","aha"]},
    "non": {"key":"heart","label":"Non-HDL cholesterol","what":"Total minus HDL estimates cholesterol in particles that can contribute to plaque.","high":"More LDL or other cholesterol-rich particles can raise this number.","low":"Lower levels generally mean fewer cholesterol deposits are likely over time.","step":"Choose pulses, vegetables and whole grains more often and ask about a personal target.","refs":["lip","aha"]},
    "bt": {"key":"liver","label":"Total bilirubin","what":"A yellow pigment forms when old red cells break down and the liver processes the waste.","high":"Faster red cell breakdown, liver problems or blocked bile flow can raise it.","low":"Small amounts commonly have little clinical significance.","step":"Review this result alongside other liver tests. Seek medical advice for yellow eyes or skin.","refs":["mayo","bil"]},
    "bd": {"key":"liver","label":"Direct bilirubin","what":"The liver changes bilirubin into this water-soluble form for removal in bile.","high":"More may remain in blood when liver processing or bile drainage is impaired.","low":"Low concentrations can occur normally.","step":"Review with total bilirubin and other liver tests if symptoms develop.","refs":["bil","mayo"]},
    "bi": {"key":"liver","label":"Indirect bilirubin","what":"This fraction has not yet been made water-soluble by the liver.","high":"More red cell breakdown or slower liver processing can increase it.","low":"A small amount usually has little significance by itself.","step":"Bring previous liver tests for comparison if the level concerns you.","refs":["bil","mayo"]},
    "tp": {"key":"liver","label":"Total protein","what":"This measures the combined amount of albumin and other proteins in blood.","high":"Dehydration or extra immune proteins can increase it.","low":"Loss of protein, poor absorption or lower production may reduce it.","step":"Aim for balanced meals and follow any individual protein guidance from your clinician.","refs":["protein"]},
    "alb": {"key":"liver","label":"Albumin","what":"A liver-made protein keeps fluid in blood vessels and carries other substances.","high":"High values often reflect concentrated blood from fluid loss.","low":"Inflammation, protein loss or liver problems may lower it.","step":"Mention new swelling or unexplained weight change to your clinician.","refs":["protein"]},
    "glob": {"key":"liver","label":"Globulin","what":"Globulins include immune and transport proteins. Many labs estimate their combined amount by subtracting albumin from total protein.","high":"Inflammation and increased antibody production can raise it.","low":"Protein loss or reduced immune protein production may lower it.","step":"Discuss persistent changes together with albumin and total protein.","refs":["protein"]},
    "ag": {"key":"liver","label":"Albumin / globulin","what":"This compares albumin with globulins in the blood.","high":"A lower globulin level can increase the ratio.","low":"Lower albumin or higher globulins can reduce it.","step":"Look at both component levels before interpreting a future change.","refs":["protein"]},
    "ast": {"key":"liver","label":"AST (SGOT)","what":"An enzyme from liver and muscle cells can enter blood when cells are injured.","high":"Liver irritation, strenuous exercise and muscle injury can raise it.","low":"Low activity usually needs no specific action.","step":"Tell your doctor about intense workouts and medicines if a repeat result rises.","refs":["ast","lft"]},
    "alt": {"key":"liver","label":"ALT (SGPT)","what":"This enzyme is found mainly in liver cells and may leak into blood with injury.","high":"Liver inflammation, fat buildup or certain medicines may raise it.","low":"A small amount in blood is common.","step":"Review medicines and herbal products before adding a new supplement.","refs":["alt","lft"]},
    "aa": {"key":"liver","label":"AST / ALT ratio","what":"This divides AST activity by ALT activity. The pattern can add context when enzymes rise.","high":"More AST relative to ALT raises the ratio, including after some muscle injuries.","low":"Relatively higher ALT lowers it. The ratio alone cannot identify a cause.","step":"Use the individual enzyme readings and clinical history to interpret the ratio.","refs":["ast","alt"]},
    "alp": {"key":"liver","label":"Alkaline phosphatase","what":"This enzyme comes mainly from bile ducts and bone, so the link to the liver is shared.","high":"Bile drainage problems or increased bone turnover can raise it.","low":"Low values can accompany inadequate nutrition, certain deficiencies or less common bone disorders.","step":"Ask if it should be repeated before considering mineral supplements.","refs":["alp","lft"]},
    "ggt": {"key":"liver","label":"GGT","what":"This enzyme helps assess the liver and bile ducts alongside ALP.","high":"Bile flow problems, alcohol or some medicines can raise it.","low":"A low result is usually expected.","step":"Review alcohol exposure and medicines if GGT becomes elevated.","refs":["ggt"]},
    "bun": {"key":"kidneys","label":"Urea nitrogen (BUN)","what":"This measures nitrogen in urea, a protein waste product made in the liver and cleared by kidneys.","high":"Fluid loss, higher protein intake or reduced filtration can raise it.","low":"Lower protein intake, excess fluid or reduced urea production can lower it.","step":"Discuss major protein diet changes before repeating the test.","refs":["bun"]},
    "urea": {"key":"kidneys","label":"Urea","what":"This test looks at urea in the blood. The liver converts waste nitrogen to urea for the kidneys to remove in urine.","high":"Dehydration or slower kidney clearance may increase it.","low":"Lower protein intake or lower liver production may reduce it.","step":"Follow your usual fluid guidance and compare with creatinine.","refs":["bun"]},
    "cr": {"key":"kidneys","label":"Creatinine","what":"Muscles produce this waste product, which kidneys filter from blood.","high":"Reduced filtration, dehydration or intense exercise can increase the level.","low":"Lower muscle mass can reduce it even when filtration has not changed.","step":"Ask if eGFR and urine albumin testing are useful given your risk factors.","refs":["cr"]},
    "ua": {"key":"kidneys","label":"Uric acid","what":"Purines from cells and food break down into uric acid, much of which leaves through the kidneys.","high":"Reduced removal or increased production can encourage gout or stones.","low":"Some medicines or increased kidney loss can lower it.","step":"Discuss any painful swollen joints or stones and limit frequent sugary drinks.","refs":["ua"]},
    "na": {"key":"whole","label":"Sodium","what":"This electrolyte helps regulate fluid balance and nerve signalling.","high":"Water loss can leave sodium more concentrated.","low":"Excess water relative to sodium, salt losses or certain medicines can lower it.","step":"Follow any personal fluid guidance. Do not use this value alone to change salt intake.","refs":["ele"]},
    "k": {"key":"whole","label":"Potassium","what":"This mineral helps muscles contract and the heart maintain its rhythm.","high":"Reduced kidney clearance or certain medicines can raise it. Large changes can disturb heart rhythm.","low":"Vomiting, diarrhoea or some diuretics can reduce it and cause weakness.","step":"Check with a clinician before using potassium supplements or potassium-based salt substitutes.","refs":["ele"]},
    "cl": {"key":"whole","label":"Chloride","what":"This electrolyte helps balance fluid and acidity in blood.","high":"Water loss and some changes in acid balance can raise chloride.","low":"Persistent vomiting or diuretics can lower it.","step":"Report ongoing vomiting or fluid losses, especially if you take diuretics.","refs":["ele"]},
    "bc": {"key":"kidneys","label":"BUN / creatinine","what":"This compares two waste products influenced by filtration and other processes.","high":"Dehydration or greater urea production can increase it.","low":"Less urea production or relatively more creatinine can lower it.","step":"Look at both waste results and hydration before drawing conclusions.","refs":["bun","cr"]},
    "t3": {"key":"thyroid","label":"Total T3","what":"T3 is an active thyroid hormone that helps regulate energy use.","high":"An overactive thyroid or more hormone-binding proteins can raise total T3.","low":"Illness or lower thyroid hormone production can reduce it.","step":"Tell your clinician about recent illness and any thyroid-related symptoms.","refs":["thy"]},
    "t4": {"key":"thyroid","label":"Total T4","what":"The thyroid releases T4, which tissues can convert into T3.","high":"Extra thyroid hormone production or changes in binding proteins can increase total T4.","low":"Less production or fewer binding proteins can lower the total.","step":"If symptoms persist, ask whether a free T4 measurement would clarify the picture.","refs":["thy"]},
    "tsh": {"key":"thyroid","label":"TSH","what":"The pituitary gland signals the thyroid to make hormones by releasing TSH.","high":"A stronger signal can occur when the thyroid produces too little hormone.","low":"A weaker signal can occur with excess thyroid hormone or a pituitary problem.","step":"Mention biotin in hair or nail supplements before testing. It can distort some thyroid results.","refs":["thy","tsh"]},
    "gluc": {"key":"pancreas","label":"Blood glucose","what":"This is a snapshot of blood sugar. Timing in relation to meals matters when interpreting it.","high":"Insulin resistance, stress or illness can raise it.","low":"Long fasting or some medicines can lower glucose. Very low glucose can cause sweating or confusion.","step":"Tell your clinician when you last ate. Compare this result with the range for the same type of sample.","refs":["sugar"]}
  };

  // Use exact aliases after punctuation and spelling normalization. No fuzzy or substring matches.
  const normalize = value => String(value ?? '').slice(0,512).normalize('NFKC').toLowerCase()
    .replace(/haem/g,'hem').replace(/leucoc/g,'leukoc').replace(/colour/g,'color')
    .replace(/[^a-z0-9%#]+/g,' ').replace(/\s+/g,' ').trim();
  const blood = new Map(), urine = new Map();
  function aliases(map, table) {
    for(const [id,list] of Object.entries(table)) {
      for(const variant of list.split('|')) {
        const name = normalize(variant);
        if(!records[id] || !name || (map.has(name) && map.get(name)!==id)) throw Error('Invalid test alias');
        map.set(name,id);
      }
    }
  }
  aliases(blood, {
    hb:'hemoglobin|hemoglobin hb|hb hemoglobin|hemoglobin hgb|hb|hgb|hb %|hemoglobin %|hb content',
    rbc:'rbc|rbcs|red blood cells|red cells|red blood cell count|red cell count|rbc count|total rbc|total rbc count|erythrocyte count|red blood cell count rbc|rbc red blood cell count|erythrocytes',
    hct:'hematocrit|hematocrit hct|hematocrit pcv|hct|pcv|pcv hct|packed cell volume|packed cell volume pcv|pcv hematocrit',
    mcv:'mcv|mean corpuscular volume|mean corpuscular volume mcv|mean cell volume',
    mch:'mch|mean corpuscular hemoglobin|mean corpuscular hemoglobin mch|mean cell hemoglobin',
    mchc:'mchc|mean corpuscular hemoglobin concentration|mean corpuscular hemoglobin concentration mchc|mean cell hemoglobin concentration',
    rdw:'rdw|rdw cv|rdw sd|red cell distribution width|red cell distribution width rdw|red cell distribution width cv|red cell distribution width sd|red blood cell distribution width|rdwcv|rdwsd',
    wbc:'wbc|wbcs|white blood cell count|white blood cells|white cell count|total wbc count|total wbc|wbc count|total leukocyte count|tlc|leukocyte count|total leukocyte count tlc|total leukocytes|white blood cell count wbc|wbc total|total white blood cell count',
    plt:'platelet count|platelets|platelets count|platelet count plt|plt|total platelet count|platelet',
    mpv:'mpv|mean platelet volume|mean platelet volume mpv', pdw:'pdw|platelet distribution width|platelet distribution width pdw',
    vitd:'vitamin d 25 oh|vitamin d total 25 oh|vitamin d 25 oh total|25 hydroxy vitamin d|25 hydroxyvitamin d|25 oh vitamin d|25 oh vitamin d total|25 oh d|25 oh d total|25ohd|25 oh vit d|vitamin d 25 hydroxy|vitamin d 25 hydroxy total|25 hydroxyvitamin d total|vitamin d total|vitamin d 25oh|vitamin d 25oh total|25 ohvit d|25oh vitamin d',
    b12:'vitamin b12|vit b12|b12|vitamin b 12|vitamin b12 cobalamin|cobalamin',
    a1c:'hba1c|a1c|hb a1c|hba1c %|glycated hemoglobin|glycated hemoglobin hba1c|glycosylated hemoglobin|glycosylated hemoglobin hba1c|hemoglobin a1c|hba1c glycated hemoglobin|hba1c glycosylated hemoglobin|hemoglobin a1c hba1c',
    eag:'eag|estimated average glucose|estimated average glucose eag|estimated average blood glucose|estimated average blood glucose eag|estimated avg glucose|average glucose eag',
    glu:'fbs|fbg|fpg|fasting glucose|glucose fasting|fasting blood glucose|fasting plasma glucose|fasting blood sugar|blood glucose fasting|blood sugar fasting|fasting sugar|fasting blood sugar fbs|glucose f|glucose fasting plasma|glucose fasting blood|fasting plasma glucose fpg|fasting blood glucose fbg',
    gluc:'blood sugar|blood glucose|blood glucose random|random glucose|glucose random|random blood sugar|random blood glucose|rbs|rbg|glucose blood|post prandial blood sugar|postprandial blood glucose|post prandial glucose|postprandial glucose|ppbs|ppbg|plasma glucose|serum glucose|glucose plasma|glucose serum',
    tc:'cholesterol|cholesterol total|total cholesterol|tc|total cholesterol tc',
    tg:'triglycerides|triglyceride|triglycerides tg|tg|triglycerides tgl',
    hdl:'hdl|hdl c|hdl cholesterol|cholesterol hdl|hdl chol|high density lipoprotein cholesterol|hdl cholesterol direct|hdl cholesterol hdl c|hdl direct',
    ldl:'ldl|ldl c|ldl cholesterol|cholesterol ldl|ldl chol|low density lipoprotein cholesterol|ldl cholesterol calculated|ldl cholesterol direct|ldl cholesterol ldl c|ldl calculated|ldl direct|direct ldl|direct ldl cholesterol',
    vldl:'vldl|vldl c|vldl cholesterol|cholesterol vldl|vldl cholesterol calculated|very low density lipoprotein cholesterol',
    tch:'total hdl ratio|tc hdl ratio|tc hdl|total cholesterol hdl ratio|total cholesterol hdl cholesterol ratio|cholesterol hdl ratio|chol hdl ratio|total cholesterol hdl|tc hdl c',
    ldh:'ldl hdl ratio|ldl hdl|ldl cholesterol hdl cholesterol ratio|ldl c hdl c ratio',
    non:'non hdl|nonhdl|non hdl c|non hdl cholesterol|nonhdl cholesterol|cholesterol non hdl|non hdl cholesterol calculated',
    bt:'bilirubin total|total bilirubin|total bilirubin tbil|tbil|t bilirubin',
    bd:'bilirubin direct|direct bilirubin|conjugated bilirubin|bilirubin conjugated|direct bilirubin conjugated|dbil',
    bi:'bilirubin indirect|indirect bilirubin|unconjugated bilirubin|bilirubin unconjugated|indirect bilirubin calculated|ibil',
    tp:'total protein|proteins total|protein total|total proteins|total protein tp',
    alb:'albumin|albumin alb|alb',
    glob:'globulin|globulins|globulin calculated|total globulin',
    ag:'albumin globulin ratio|a g ratio|ag ratio|a g|albumin globulin|albumin to globulin ratio',
    ast:'ast|sgot|ast sgot|sgot ast|aspartate aminotransferase|aspartate aminotransferase ast|aspartate transaminase|aspartate transaminase ast',
    alt:'alt|sgpt|alt sgpt|sgpt alt|alanine aminotransferase|alanine aminotransferase alt|alanine transaminase|alanine transaminase alt',
    aa:'ast alt ratio|sgot sgpt ratio|ast alt|sgot sgpt|de ritis ratio',
    alp:'alp|alkaline phosphatase|alkaline phosphatase alp|alp alkaline phosphatase|alk phos',
    ggt:'ggt|gamma gt|gamma glutamyl transferase|gamma glutamyl transferase ggt|gamma glutamyltransferase|gamma glutamyl transpeptidase|ggtp',
    bun:'blood urea nitrogen|blood urea nitrogen bun|bun|urea nitrogen|urea nitrogen bun',
    urea:'urea|blood urea',
    cr:'creatinine|creatinine enzymatic|blood creatinine|creatinine cr|s creatinine',
    ua:'uric acid|blood uric acid',
    na:'sodium|sodium na|na|na sodium',
    k:'potassium|potassium k|k potassium|k',
    cl:'chloride|chlorides|chloride cl|cl|cl chloride',
    bc:'bun creatinine ratio|bun cr ratio|bun creatinine|blood urea nitrogen creatinine ratio|bun to creatinine ratio|bun creat ratio',
    t3:'total t3|t3 total|triiodothyronine total|total triiodothyronine|total triiodothyronine t3|triiodothyronine t3 total',
    t4:'total t4|t4 total|thyroxine total|total thyroxine|total thyroxine t4|thyroxine t4 total',
    tsh:'tsh|thyroid stimulating hormone|thyroid stimulating hormone tsh|tsh thyroid stimulating hormone|thyrotropin|tsh ultrasensitive|tsh ultra sensitive|ultrasensitive tsh|tsh 3rd generation|tsh third generation|tsh high sensitivity'
  });
  aliases(urine, {
    color:'color', clarity:'clarity|appearance|transparency|turbidity',
    sg:'specific gravity|specific gravity sg|sg|sp gr', ph:'ph|reaction ph',
    ugluc:'glucose|sugar|glucose strip|glucose dipstick',
    uprot:'protein|proteins|protein strip|protein dipstick|protein qualitative',
    ket:'ketones|ketone|ketone bodies|ketone bodies acetone',
    ublood:'blood|blood strip|occult blood|hemoglobin|blood dipstick',
    ubili:'bilirubin|bile pigments bilirubin', uro:'urobilinogen', le:'leukocyte esterase|leukocytes esterase', nit:'nitrite|nitrites',
    pus:'pus cells|pus cell|wbc|wbcs|white cells|white blood cells|leukocytes|white blood cells wbc|pus cells wbc|wbc count|white blood cell count',
    urbc:'red blood cells|red cells|rbc|rbcs|erythrocytes|red blood cells rbc|rbc count|red blood cell count',
    epi:'epithelial cells|epithelial cell|epithelial cells squamous|squamous epithelial cells',
    casts:'casts|cast', crystals:'crystals|crystal', yeast:'yeast|yeast cells', bacteria:'bacteria'
  });
  const diff = new Map();
  for(const [pct,abs,names] of [
    ['neut','anc','neutrophils|neutrophil|neut|neu'],
    ['lymph','alc','lymphocytes|lymphocyte|lymph|lym'],
    ['mono','amc','monocytes|monocyte|mono'],
    ['eos','aec','eosinophils|eosinophil|eos'],
    ['baso','abc','basophils|basophil|baso']
  ]) {
    blood.set(abs,abs);
    for(const name of names.split('|')) {
      diff.set(name,{pct,abs});
      for(const variant of [name+' #', 'absolute '+name, 'abs '+name, name+' absolute',name+' abs', 'absolute '+name+' count','absolute '+name+' count '+abs])
        blood.set(variant,abs);
      for(const variant of [name+' %',name+' percent',name+' percentage']) blood.set(variant,pct);
    }
  }
  const percentIds = new Set(['neut','lymph','mono','eos','baso']);
  const countIds = new Set(['anc','alc','amc','aec','abc']);
  const onlyUrine = new Set(['urobilinogen','leukocyte esterase','leukocytes esterase']);
  function lookup(name, unit='') {
    if(typeof name!=='string' || !name.trim() || name.length>240 || String(unit).length>90) return null;
    // Reject non-Latin specimen qualifiers rather than silently deleting their meaning.
    if(/[<>]/.test(name) || /\p{L}/u.test(name.normalize('NFKC').replace(/[A-Za-z]/g,''))) return null;
    let s=normalize(name);
    const u=normalize(unit), raw=String(unit).normalize('NFKC').toLowerCase().replace(/\s+/g,'');
    const isPercent=u==='%' || u==='percent';
    const isCount=/\/(?:[uμ]l|c?mm3|cumm|mm\^3)$/.test(raw) || /10(?:\^|\*\*)?(?:3|6|9|12)\/l$/.test(raw) || /\b(?:cumm|cu mm|cells|thousand|millions)\b/.test(u);
    const urineLabel=/\b(?:urine|urinalysis|urinary)\b/.test(s);
    const microscopic=/\b(?:hpf|lpf|high power field|low power field)\b/.test(u+' '+s);
    let id;
    if(urineLabel || onlyUrine.has(s)) {
      if(/\b(?:plasma|serum|whole blood|blood glucose|blood sugar)\b/.test(s)) return null;
      s=s.replace(/\b(?:urine|urinalysis|urinary|microscopy|microscopic|hpf|lpf|in urine|of urine)\b/g,' ').replace(/\s+/g,' ').trim();
      id=urine.get(s);
      if (microscopic && ['ublood','ugluc','uprot','ket','ubili','le','nit'].includes(id)) return null;
    } else {
      // A field unit does not establish whether the sample is urine, stool or another specimen.
      if(microscopic) return null;
      id=blood.get(s);
      s=s.replace(/^(serum|plasma|whole blood) | (serum|plasma|whole blood)$/g,'');
      if(!id) id=blood.get(s);
      if(!id && diff.has(s)) id=isPercent ? diff.get(s).pct : isCount ? diff.get(s).abs : '';
      if(percentIds.has(id) && unit && !isPercent) return null;
      if(countIds.has(id) && isPercent) return null;
      if(['rbc','wbc','hb'].includes(id) && /strip|dipstick|qualitative/.test(u)) return null;
      if(['na','cl','k'].includes(s) && !/^(mmol|meq) l$/.test(u)) return null;
    }
    const r=records[id];
    return r ? {...r,refs:[...r.refs]} : null;
  }
  globalThis.AtlasGuide={lookup,systems,sources};
})();
