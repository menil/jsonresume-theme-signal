declare module "handlebars/dist/cjs/handlebars.js" {
  import Handlebars from "handlebars";
  export default Handlebars;
}

declare module "*.hbs" {
  const content: string;
  export default content;
}

declare module "*.css" {
  const content: string;
  export default content;
}
