#!/usr/bin/env python3
"""Validate UI edge VFX 24-frame transparent PNG ZIP with Python standard library."""
import argparse
import importlib.util
import json
import struct
from pathlib import Path
from zipfile import ZipFile

def decode_rgba(data):
    module = Path(__file__).resolve().parent / 'validate-baked-output.py'
    spec=importlib.util.spec_from_file_location('fxj_png_decoder',module)
    helper=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(helper)
    return helper.decode_png(data)

def check(filename):
    with ZipFile(filename) as archive:
        if archive.testzip() is not None:
            raise AssertionError('ZIP CRC failure')
        manifest=json.loads(archive.read('manifest.json'))
        assert manifest['schema']=='FXJ_UI_EDGE_FX_V1'
        assert manifest['typeId']=='ui.edge-fx'
        assert manifest['frameCount']==24 and manifest['fps']==8
        assert manifest['frameSize']=={'width':512,'height':512}
        assert manifest['alpha'] is True and manifest['transparent'] is True
        assert manifest['assetIncluded'] is False
        assert manifest['seamless'] is False and manifest['loopCandidate'] is True
        assert manifest['loopEndpointExact'] is True
        assert manifest['anchor']=={'x':0.5,'y':0.5}
        filenames=['frames/fx_'+str(i).zfill(3)+'.png' for i in range(24)]
        assert set(archive.namelist())==set(filenames+['manifest.json']), 'Unexpected ZIP entries'
        for name in filenames:
            image=archive.read(name)
            if image[:8]!=b'\x89PNG\r\n\x1a\n':
                raise AssertionError('Invalid PNG signature in '+name)
            width,height,depth,color=struct.unpack('>IIBB',image[16:26])
            assert (width,height,depth,color)==(512,512,8,6),name
        alpha={}
        for i in (0,12,23):
            _,_,rows=decode_rgba(archive.read(filenames[i]))
            vis=sum(sum(row[k+3]>0 for k in range(0,len(row),4)) for row in rows)
            empty=512*512-vis
            assert 100<vis<512*512-100, 'Missing transparent/visible pixels'
            alpha[i]={'visiblePixels':vis,'transparentPixels':empty}
        return {'status':'PASS','file':str(filename),'bytes':Path(filename).stat().st_size,
                'frames':24,'rgba8':True,'transparent':True,'loopCandidate':True,
                'seamlessClaim':False,'sourceKind':manifest['sourceKind'],
                'assetEmbedded':manifest['assetIncluded'],'sampleAlpha':alpha}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('zip_file')
    args=p.parse_args()
    print(json.dumps(check(args.zip_file),ensure_ascii=False,indent=2))
