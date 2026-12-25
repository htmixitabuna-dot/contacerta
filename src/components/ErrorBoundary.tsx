import { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
  };

  static getDerivedStateFromError(): State {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro capturado pelo ErrorBoundary:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F8F6] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white rounded-3xl p-8 text-center card-soft">
            <h1 className="font-display text-2xl font-bold text-[#0B3D2E] mb-3">
              Ops, algo deu errado
            </h1>
            <p className="text-sm text-[#5C6E67] leading-relaxed mb-6">
              Ocorreu um problema inesperado ao carregar o Conta Certa. Seus dados locais continuam salvos neste aparelho.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-[#0B3D2E] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#11573E] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
