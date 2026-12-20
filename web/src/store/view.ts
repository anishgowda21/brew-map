import { create } from "zustand";

export const useViewStore = create<
  { chain: boolean; helpOpen: boolean; listOpen: boolean }
>()(() => ({
  chain: false,
  helpOpen: false,
  listOpen: true,
}));

export const viewActions = {
  setChain: (chain: boolean) => useViewStore.setState({ chain }),
  toggleHelp: () =>
    useViewStore.setState((s) => ({ helpOpen: !s.helpOpen })),
  setList: (listOpen: boolean) => useViewStore.setState({ listOpen }),
  toggleList: () =>
    useViewStore.setState((s) => ({ listOpen: !s.listOpen })),
};
