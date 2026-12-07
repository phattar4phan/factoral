{
  description = "Python 3.13";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.05";
  };

  outputs = { self, nixpkgs }:
    let 
      system = "x86_64-linux";

      pkgs = import nixpkgs {
        inherit system;

        config = {
          allowUnfree = true;
          cudaSupport = true;

          cudaCapabilities = [ "8.6" ];
        };
      };

    in {
      devShells.${system}.default = pkgs.mkShell {
        name = "cuda";

        packages = with pkgs; [
          python313

          cudaPackages.cuda_nvcc
          cudaPackages.cuda_cudart
          cudaPackages.cudnn

          gcc
          gnumake
          cmake
          ninja
          pkg-config
          git

          zlib
          stdenv.cc.cc.lib
        ];

        shellHook = ''
          export CUDA_PATH="${pkgs.cudaPackages.cuda_nvcc}"
          export CUDA_HOME="$CUDA_PATH"

          export LD_LIBRARY_PATH="/run/opengl-driver/lib:${pkgs.stdenv.cc.cc.lib}/lib:$LD_LIBRARY_PATH"

          export PYTHONUNBUFFERED=1
          export UV_PROJECT_ENVIRONMENT=env

          if [ ! -d "env" ]; then
            uv venv env
          fi
          
          source env/bin/activate

          python --version
          nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv
        '';
      };
    };
}