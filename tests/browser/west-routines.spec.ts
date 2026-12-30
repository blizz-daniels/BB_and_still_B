import { test, expect } from "@playwright/test";

test.use({
  viewport:{width:844,height:390},
  hasTouch:true,
  launchOptions:{args:["--disable-webgl"]},
});

for(const actor of ["charles","reggie"]){
  test(actor+" can call, stow, take a seat and leave the car in West Island",async({page})=>{
    test.setTimeout(300000);
    const errors:string[]=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto("/");
    if(actor==="reggie"){
      await page.locator('a[href="#west-island"]').tap();
      await page.getByRole("button",{name:"Explore as Reggie"}).tap({timeout:90000});
    }else await page.locator('a[href="#play"]').tap();
    const game=page.locator("canvas[data-mode]");
    const attr=async(name:string,value:string)=>expect(game).toHaveAttribute("data-"+name,value,{timeout:80000});
    await attr("lead",actor);
    await attr("mode","foot");
    await page.keyboard.down("n");
    await attr("handset","held");
    await page.keyboard.up("n");
    await attr("handset","stowed");
    await page.getByRole("button",{name:"Enter",exact:true}).tap();
    await attr("mode","drive");
    await attr("motion-take","Driver");
    await page.getByRole("button",{name:"Exit",exact:true}).tap();
    await attr("mode","foot");
    await attr("lead",actor);
    expect(errors).toEqual([]);
  });
}
