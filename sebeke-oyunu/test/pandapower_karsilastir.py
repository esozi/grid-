"""Aynı şebekeyi pandapower ile çözer; dogrula.js içindeki beklenen değerlerin kaynağı.
pip install pandapower"""
import pandapower as pp
import pandapower.networks as pn

for ad, acik in [("özgün düzen", [33, 34, 35, 36, 37]), ("yeni düzen", [7, 9, 14, 32, 37])]:
    net = pn.case33bw()
    net.line["in_service"] = [i + 1 not in acik for i in range(len(net.line))]
    pp.runpp(net, numba=False)
    print(ad, "kayıp", round(net.res_line.pl_mw.sum() * 1000, 4), "kW, en düşük gerilim",
          round(net.res_bus.vm_pu.min(), 6), "pu")
