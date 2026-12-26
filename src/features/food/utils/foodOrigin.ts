/** Where "back to the menu" should go: KREYA'27 when the student came from the fest pages, else Campus Food. */
export const foodHome = () =>
  typeof window !== 'undefined' && sessionStorage.getItem('bl_food_origin') === 'kreya' ? '/app/kreya' : '/app/campus-food';

/** Go back one step when there is history inside the app, otherwise to the right food home. */
export function goBackFood(router: { back: () => void; push: (p: string) => void }) {
  if (typeof window !== 'undefined' && window.history.length > 1) router.back();
  else router.push(foodHome());
}
