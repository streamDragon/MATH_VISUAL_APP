import {test,expect} from '@playwright/test';
const pageSizes=[320,390,412];
for(const width of pageSizes){
 test('meaning weave mobile width '+width,async({page})=>{
  await page.setViewportSize({width,height:844});
  await page.goto('/problem-map.html?lesson=increasing&legacy=1');
  await expect(page.locator('#flowQuestion')).toContainText('שקולים');
  await expect(page.locator('#weaveCheck')).toBeVisible();
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  expect(overflow).toBeLessThanOrEqual(4);
  await page.locator('[data-weave-answer="0"]').click();
  await page.locator('#weaveCheck').click();
  await expect(page.locator('#flowNext')).toBeDisabled();
  await page.locator('[data-weave-answer="1"]').click();
  await page.locator('#weaveCheck').click();
  await expect(page.locator('#flowRows .flow-layer')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#flowRows .flow-layer')).toHaveCount(1);
  await page.locator('#flowNext').click();
  await expect(page.locator('#flowOptions svg')).toHaveCount(5);
  await page.screenshot({path:'test-results/meaning-weave-'+width+'.png',fullPage:true});
 });
}
test('relation sorting and transfer do not credit guesses',async({page})=>{
 await page.goto('/problem-map.html?lesson=increasing&legacy=1');
 await page.evaluate(()=>localStorage.removeItem('vizy_weave_v1_increasing'));
 await page.reload();
 const choose=async(indexes:number[])=>{
  for(const i of indexes)await page.locator('[data-weave-answer="'+i+'"]').click();
  await page.locator('#weaveCheck').click();
  if(await page.locator('#flowNext').count())await expect(page.locator('#flowNext')).toBeEnabled();
 };
 await choose([0,1]);await page.locator('#flowNext').click();
 await choose([0,1,2]);await page.locator('#flowNext').click();
 const answers=['equivalent','sufficient','necessary','compatible','contradiction'];
 for(const [i,answer] of answers.entries())await page.locator('[data-weave-sort="'+i+'"]').selectOption(answer);
 await page.locator('#weaveCheck').click();
 await expect(page.locator('#flowNext')).toBeEnabled();
 await page.locator('#flowNext').click();
 await choose([0,1]);
 await expect(page.locator('#flowFinish')).toContainText('העברה חדשה');
});
test('meaning routes load with no JavaScript exceptions',async({page})=>{
 const exceptions:string[]=[];
 page.on('pageerror',error=>exceptions.push(error.message));
 for(const lesson of ['increasing','slope-minus-four','difference-squares']){
  await page.goto('/problem-map.html?lesson='+lesson);
  await expect(page.locator(lesson==='slope-minus-four'?'#flowQuestion':'#iqQuestion')).toBeVisible();
 }
 expect(exceptions).toEqual([]);
});
