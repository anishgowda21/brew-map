import { create } from "zustand";

export const useViewStore = create<{ chain: boolean; helpOpen: boolean }>()(() => ({
  chain: false,
  helpOpen: false,
}));

export const viewActions = {
  setChain: (chain: boolean) => useViewStore.setState({ chain }),
  toggleHelp: () =>
    useViewStore.setState((s) => ({ helpOpen: !s.helpOpen })),
};
