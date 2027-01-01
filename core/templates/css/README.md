# Global styles

- `oppia.css` contains custom styles for Oppia.
- `oppia-material.scss` defines the Angular Material theme. Angular CLI compiles
  it for both the application and frontend tests. Edit the source palettes here
  to change theme colors.
- `oppia-material.css` is the generated stylesheet from the previous Material
  implementation, introduced in #9577. It is no longer loaded. Do not edit it.

Keep component-specific overrides in the component stylesheet and scope them
to the component that needs them.
