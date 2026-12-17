Shader "OpenVFX/Sheet Add"
{
    Properties
    {
        [PerRendererData] _MainTex ("Add page", 2D) = "black" {}
        [HideInInspector] _RendererColor ("Tint", Color) = (1,1,1,1)
    }
    SubShader
    {
        Tags { "Queue"="Transparent" "RenderType"="Transparent" "IgnoreProjector"="True" }
        Pass
        {
            Cull Off
            ZWrite Off
            Blend One One
            ColorMask RGB
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"

            sampler2D _MainTex;
            half4 _RendererColor;
            struct Varyings
            {
                float4 position : SV_POSITION;
                float2 uv : TEXCOORD0;
                half4 tint : COLOR;
            };

            Varyings vert(appdata_full input)
            {
                Varyings output;
                output.position = UnityObjectToClipPos(input.vertex);
                output.uv = input.texcoord.xy;
                output.tint = input.color * _RendererColor;
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                // The split add layer stores the light directly in RGB, not under alpha.
                half3 light = tex2D(_MainTex, input.uv).rgb;
                return half4(light * input.tint.rgb * input.tint.a, 0);
            }
            ENDCG
        }
    }
}
