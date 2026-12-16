import React from "react";
import type { SvgProps } from "react-native-svg";
import DinoPrincessSvgModule from "@/assets/svg/reading-a-book.svg";
import DinoProfileAvatarSvgModule from "@/assets/svg/dino-profile-avatar.svg";
import PrincessProfileAvatarSvgModule from "@/assets/svg/princess-profile-avatar.svg";
import coinSvgModule from "@/assets/svg/coin.svg";
import trophySvgModule from "@/assets/svg/trophy.svg";
import pillarCubeSmModule from "@/assets/svg/pillar/pillar-cube-sm.svg"
import pillarCubeLgModule from "@/assets/svg/pillar/pillar-cube-lg.svg"
import pillarCylinderSmModule from "@/assets/svg/pillar/pillar-cylinder-sm.svg"
import pillarCylinderLgModule from "@/assets/svg/pillar/pillar-cylinder-lg.svg"
import testSvgModule from "@/assets/svg/pillar/collectibles/test.svg"
import dinoBoyOnABookModule from "@/assets/svg/dino-boy-on-a-book.svg"
import dinoBoyArabicBookModule from "@/assets/svg/dino-boy-arabic-book.svg"
import HeartSvgModule from "@/assets/svg/heart.svg"
import DinoBoyIdleSvgModule from "@/assets/svg/dino-boy-idle.svg"
import DinoBoyIndicatingSvgModule from "@/assets/svg/dino-boy-indicating.svg"
import DinoBoyRememberingSvgModule from "@/assets/svg/dino-boy-remembering.svg"
import DinoBoyWavingSvgModule from "@/assets/svg/dino-boy-waving.svg"



// Trata caso o SVG venha encapsulado em .default
const DinoPrincessSvg = (DinoPrincessSvgModule as any).default || DinoPrincessSvgModule;
const DinoProfileAvatarSvg = (DinoProfileAvatarSvgModule as any).default || DinoProfileAvatarSvgModule;
const PrincessProfileAvatarSvg = (PrincessProfileAvatarSvgModule as any).default || PrincessProfileAvatarSvgModule;
const CoinSvg = (coinSvgModule as any).default || coinSvgModule;
const TrophySvg = (trophySvgModule as any).default || trophySvgModule;
const TestSvg= (testSvgModule as any).default || testSvgModule;

const PillarCubeLgSvg = (pillarCubeLgModule as any).default || pillarCubeLgModule
const PillarCubeSmSvg = (pillarCubeSmModule as any).default || pillarCubeSmModule
const PillarCylinderLgSvg = (pillarCylinderLgModule as any).default || pillarCylinderLgModule
const PillarCylinderSmSvg = (pillarCylinderSmModule as any).default || pillarCylinderSmModule
const DinoBoyOnABookSvg = (dinoBoyOnABookModule as any).default || dinoBoyOnABookModule
const DinoBoyArabicBookSvg = (dinoBoyArabicBookModule as any).default || dinoBoyArabicBookModule
const HeartSvg = (HeartSvgModule as any).default || HeartSvgModule;

const DinoBoyIdleSvg = (DinoBoyIdleSvgModule as any).default || DinoBoyIdleSvgModule;
const DinoBoyIndicatingSvg = (DinoBoyIndicatingSvgModule as any).default || DinoBoyIndicatingSvgModule;
const DinoBoyRememberingSvg = (DinoBoyRememberingSvgModule as any).default || DinoBoyRememberingSvgModule;
const DinoBoyWavingSvg = (DinoBoyWavingSvgModule as any).default || DinoBoyWavingSvgModule;


export const Characters = {
    DinoPrincessSvg,
    DinoProfileAvatarSvg,
    PrincessProfileAvatarSvg,
    CoinSvg,
    TrophySvg,
    PillarCubeLgSvg,
    PillarCubeSmSvg,
    PillarCylinderLgSvg,
    PillarCylinderSmSvg,
    TestSvg,
    DinoBoyOnABookSvg,
    DinoBoyArabicBookSvg,
    HeartSvg,
    DinoBoyIdleSvg,
    DinoBoyIndicatingSvg,
    DinoBoyRememberingSvg,
    DinoBoyWavingSvg
};

interface SvgAssetProps {
    name: keyof typeof Characters;
    width?: SvgProps["width"];
    height?: SvgProps["height"];
    style?: SvgProps["style"];
}

export const SvgAsset: React.FC<SvgAssetProps> = ({
    name,
    width = "100%",
    height = "100%",
    style,
}) => {
    const Component = Characters[name];

    if (!Component) {
        console.warn(`SvgAsset: Componente "${name}" not found.`);
        return null;
    }

    return <Component width={width} height={height} style={style} />;
};