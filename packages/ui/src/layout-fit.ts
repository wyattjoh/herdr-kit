// Measured widths and menu state for the pieces that reflow. Pure: no gpui-kit or herdr import.

/**
 * What `titleRow` and `crumbBand` need to reflow at narrow widths: the widths the host measured,
 * and which overflow menu is open. Create one per view, outside `render`, and pass it to both;
 * they record into it and call `cx.notify()` when a width or the menu changes.
 */
export class LayoutFit {
  private readonly widths = new Map<string, number>();
  private open: string | undefined;

  /**
   * The last measured width of an element.
   * @param id The element's id.
   * @returns The width, or undefined before its first layout.
   */
  width(id: string): number | undefined {
    return this.widths.get(id);
  }

  /**
   * Records a measured width.
   * @param id The element's id.
   * @param width Its width.
   * @returns Whether it changed, so a redraw is needed.
   */
  measured(id: string, width: number): boolean {
    if (this.widths.get(id) === width) return false;
    this.widths.set(id, width);
    return true;
  }

  /**
   * Whether an overflow menu is open.
   * @param id The id of what owns the menu.
   * @returns True while it is open.
   */
  isOpen(id: string): boolean {
    return this.open === id;
  }

  /**
   * Opens or closes an overflow menu.
   * @param id The id of what owns the menu.
   * @param open Whether it is open.
   */
  setOpen(id: string, open: boolean): void {
    if (open) this.open = id;
    else if (this.open === id) this.open = undefined;
  }
}
