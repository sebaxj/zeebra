import React, {Component} from 'react';
import {StyleSheet, View} from 'react-native';
import MapboxGL from '@rnmapbox/maps';

MapboxGL.setAccessToken('sk.eyJ1Ijoic2ViYXhqIiwiYSI6ImNsZDFjdHJjNTI0dTUzem9lazI1Y3U5anMifQ.jrVBH5jTZdK_kqTmib6Oxg');

const styles = StyleSheet.create({
  page: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5FCFF',
  },
  container: {
    height: '100%',
    width: '100%',
    backgroundColor: 'tomato',
  },
  map: {
    flex: 1,
  },
});

type ExploreProps = {};

export default class Explore extends Component<ExploreProps, {latitude: number | null; longitude: number | null}> {
  constructor(props: ExploreProps) {
    super(props);
    this.state = {
      latitude: null,
      longitude: null,
    };
  }

  componentDidMount() {
    MapboxGL.setTelemetryEnabled(false);
  }

  render() {
    return (
      <View style={styles.page}>
        <View style={styles.container}>
          <MapboxGL.MapView
            zoomEnabled={true}
            scaleBarEnabled={false}
            styleURL="mapbox://styles/mapbox/light-v11"
            style={styles.map}>
            <MapboxGL.UserLocation
              onUpdate={(location: MapboxGL.Location) => {
                this.setState({latitude: location.coords.latitude, longitude: location.coords.longitude});
              }}
            />
            <MapboxGL.Camera
              zoomLevel={15}
              animationMode="moveTo"
              centerCoordinate={[this.state.longitude || -122.419418, this.state.latitude || 37.774929]}
            />
          </MapboxGL.MapView>
        </View>
      </View>
    );
  }
}
