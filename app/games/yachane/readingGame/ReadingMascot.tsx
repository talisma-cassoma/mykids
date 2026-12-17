import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle, useWindowDimensions } from "react-native";

import { Characters, SvgAsset } from "@/components/SvgAssets";

interface ReadingMascotProps {
  name: keyof typeof Characters;
  style?: StyleProp<ViewStyle>;
}


export function ReadingMascot({ name, style }: ReadingMascotProps) {
    const { width, height } = useWindowDimensions();
    const isTablet = Math.min(width, height) >= 600;
    const mascotSize = isTablet ? 360 : 185;
  
  return (
    <View style={[styles.container, style]}>
      <SvgAsset name={name} width={mascotSize} height={mascotSize} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
});
