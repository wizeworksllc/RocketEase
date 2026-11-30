/*
 * Runs before the app hydrates, so it lands ahead of react-dom. WizeLens times
 * each React render through the global hook react-dom reads once, at load.
 */
import "@wizeworks/lens-react/install";
